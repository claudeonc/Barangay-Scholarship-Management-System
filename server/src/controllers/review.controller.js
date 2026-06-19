const prisma = require('../config/db');

// @desc    Get queue of applications to review
// @route   GET /api/reviews/queue
// @access  Private (Reviewer/Admin)
const getReviewQueue = async (req, res) => {
  try {
    const applications = await prisma.application.findMany({
      where: {
        status: {
          in: ['SUBMITTED', 'UNDER_REVIEW']
        }
      },
      include: {
        scholarship: {
          include: {
            criteria: true
          }
        },
        applicant: {
          include: {
            profile: true
          }
        }
      },
      orderBy: {
        submittedAt: 'asc'
      }
    });

    res.status(200).json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Submit a review for an application
// @route   POST /api/reviews/:applicationId
// @access  Private (Reviewer/Admin)
const submitReview = async (req, res) => {
  try {
    const applicationId = parseInt(req.params.applicationId, 10);
    const reviewerId = req.user.id;
    const { score, remarks } = req.body;

    const application = await prisma.application.findUnique({
      where: { id: applicationId }
    });

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Upsert review (one review per reviewer per application)
    const review = await prisma.review.upsert({
      where: {
        applicationId_reviewerId: {
          applicationId,
          reviewerId
        }
      },
      update: {
        totalScore: parseFloat(score),
        comments: remarks
      },
      create: {
        applicationId,
        reviewerId,
        totalScore: parseFloat(score),
        comments: remarks
      }
    });

    // Automatically update status to UNDER_REVIEW if it was SUBMITTED
    if (application.status === 'SUBMITTED') {
      await prisma.application.update({
        where: { id: applicationId },
        data: { status: 'UNDER_REVIEW' }
      });

      await prisma.statusHistory.create({
        data: {
          applicationId,
          fromStatus: 'SUBMITTED',
          toStatus: 'UNDER_REVIEW',
          reason: 'Application is now under review',
          changedBy: reviewerId
        }
      });
    }

    res.status(200).json(review);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update application status directly
// @route   PUT /api/reviews/:applicationId/status
// @access  Private (Reviewer/Admin)
const updateApplicationStatus = async (req, res) => {
  try {
    const applicationId = parseInt(req.params.applicationId, 10);
    const { status, remarks } = req.body;
    const reviewerId = req.user.id;

    // Validate status
    const validStatuses = ['APPROVED', 'REJECTED', 'SHORTLISTED', 'DISBURSED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const application = await prisma.application.update({
      where: { id: applicationId },
      data: { status },
      include: { scholarship: true }
    });

    await prisma.statusHistory.create({
      data: {
        applicationId,
        toStatus: status,
        reason: remarks || `Status updated to ${status}`,
        changedBy: reviewerId
      }
    });

    // Notify the applicant about the status change
    let notifTitle = 'Application Status Updated';
    let notifMessage = `Your application for ${application.scholarship.name} has been updated to ${status}.`;
    let notifLink = `/applicant/applications/${application.id}`;

    if (status === 'SHORTLISTED') {
      notifTitle = 'Congratulations! You are Shortlisted!';
      notifMessage = `Great news! Your application for ${application.scholarship.name} has been shortlisted.`;
      notifLink = `/applicant/applications/${application.id}/status`;
    } else if (status === 'APPROVED') {
      notifTitle = 'Application Approved';
      notifMessage = `Congratulations! Your application for ${application.scholarship.name} has been approved.`;
    } else if (status === 'REJECTED') {
      notifTitle = 'Application Update';
      notifMessage = `We regret to inform you that your application for ${application.scholarship.name} was not approved.`;
    }

    await prisma.notification.create({
      data: {
        userId: application.applicantId,
        title: notifTitle,
        message: notifMessage,
        link: notifLink
      }
    });

    res.status(200).json(application);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get reviewer dashboard statistics
// @route   GET /api/reviews/stats
// @access  Private (Reviewer/Admin)
const getReviewerStats = async (req, res) => {
  try {
    const reviewerId = req.user.id;

    const [pendingReview, reviewedByMe, approvedApplications, rejectedApplications, recentActivity] = await Promise.all([
      // Count of SUBMITTED + UNDER_REVIEW applications
      prisma.application.count({
        where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } }
      }),
      // Count of reviews by this reviewer
      prisma.review.count({
        where: { reviewerId }
      }),
      // Count of approved applications
      prisma.application.count({
        where: { status: 'APPROVED' }
      }),
      // Count of rejected applications
      prisma.application.count({
        where: { status: 'REJECTED' }
      }),
      // 5 most recent reviews by this reviewer
      prisma.review.findMany({
        where: { reviewerId },
        include: {
          application: {
            include: {
              scholarship: { select: { name: true } },
              applicant: {
                include: {
                  profile: { select: { firstName: true, lastName: true } }
                }
              }
            }
          }
        },
        orderBy: { reviewedAt: 'desc' },
        take: 5
      })
    ]);

    res.status(200).json({
      pendingReview,
      reviewedByMe,
      approvedApplications,
      rejectedApplications,
      recentActivity
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get all reviewer activities (evaluations & status changes)
// @route   GET /api/reviews/activities
// @access  Private (Reviewer/Admin)
const getReviewerActivities = async (req, res) => {
  try {
    let reviews = [];
    let statusHistories = [];

    if (req.user.role !== 'SUPER_ADMIN') {
      // For REVIEWER users, only fetch activities performed by other REVIEWERs (not ADMINs).
      // For ADMIN users, fetch everything.
      const isReviewer = req.user.role === 'REVIEWER';

      const results = await Promise.all([
        prisma.review.findMany({
          where: isReviewer ? { reviewer: { role: 'REVIEWER' } } : {},
          include: {
            reviewer: {
              include: { profile: { select: { firstName: true, lastName: true } } }
            },
            application: {
              include: {
                scholarship: { select: { name: true } },
                applicant: {
                  include: { profile: { select: { firstName: true, lastName: true } } }
                }
              }
            }
          }
        }),
        prisma.statusHistory.findMany({
          where: isReviewer ? {
            // Only include status changes made by REVIEWER-role users
            application: { status: { notIn: ['DISBURSED'] } },
          } : {},
          include: {
            application: {
              include: {
                scholarship: { select: { name: true } },
                applicant: {
                  include: { profile: { select: { firstName: true, lastName: true } } }
                }
              }
            }
          }
        })
      ]);
      reviews = results[0];
      statusHistories = results[1];

      // For reviewers, further filter status histories to only those changed by REVIEWER-role users
      if (isReviewer) {
        const reviewerUsers = await prisma.user.findMany({
          where: { role: 'REVIEWER' },
          select: { id: true }
        });
        const reviewerIds = new Set(reviewerUsers.map(u => u.id));
        statusHistories = statusHistories.filter(h => reviewerIds.has(h.changedBy));
      }
    }

    // Fetch system activities only for SUPER_ADMIN
    let systemActivities = [];
    if (req.user.role === 'SUPER_ADMIN') {
      try {
        systemActivities = await prisma.systemActivity.findMany({
          include: {
            user: { include: { profile: { select: { firstName: true, lastName: true } } } },
            targetUser: { include: { profile: { select: { firstName: true, lastName: true } } } }
          }
        });
      } catch (err) {
        console.warn('SystemActivity table not available yet. Run "prisma db push" to create it.', err.code);
      }
    }

    // We need to fetch the profiles of the users who changed the status.
    // Since StatusHistory only has changedBy (userId), we map them manually.
    const changerIds = [...new Set(statusHistories.map(h => h.changedBy))];
    const changers = await prisma.user.findMany({
      where: { id: { in: changerIds }, role: { in: ['REVIEWER', 'ADMIN', 'SUPER_ADMIN'] } },
      include: { profile: { select: { firstName: true, lastName: true } } }
    });
    
    // Map changers for quick lookup
    const changerMap = {};
    changers.forEach(c => { changerMap[c.id] = c; });

    const activities = [];

    // Map Reviews to Activity
    reviews.forEach(r => {
      if (!r.application?.applicant?.profile || !r.reviewer?.profile) return;
      activities.push({
        id: `rev_${r.id}`,
        type: 'EVALUATION',
        reviewerId: r.reviewerId,
        reviewerName: `${r.reviewer.profile.lastName}, ${r.reviewer.profile.firstName}`,
        reviewerRole: r.reviewer.role,
        applicantName: `${r.application.applicant.profile.lastName}, ${r.application.applicant.profile.firstName}`,
        scholarshipName: r.application.scholarship.name,
        score: r.totalScore,
        decision: null,
        timestamp: r.reviewedAt,
        applicationId: r.applicationId
      });
    });

    // Map StatusHistories to Activity
    statusHistories.forEach(h => {
      const changer = changerMap[h.changedBy];
      if (!changer || !changer.profile || !h.application?.applicant?.profile) return;
      activities.push({
        id: `stat_${h.id}`,
        type: 'DECISION',
        reviewerId: h.changedBy,
        reviewerName: `${changer.profile.lastName}, ${changer.profile.firstName}`,
        reviewerRole: changer.role,
        applicantName: `${h.application.applicant.profile.lastName}, ${h.application.applicant.profile.firstName}`,
        scholarshipName: h.application.scholarship.name,
        score: null,
        decision: h.toStatus,
        timestamp: h.changedAt,
        applicationId: h.applicationId
      });
    });

    // Map SystemActivities to Activity
    systemActivities.forEach(act => {
      activities.push({
        id: `sys_${act.id}`,
        type: 'ACCOUNT_UPDATE',
        reviewerId: act.userId,
        reviewerName: act.user?.profile ? `${act.user.profile.lastName}, ${act.user.profile.firstName}` : 'Unknown Admin',
        applicantName: act.targetUser?.profile ? `${act.targetUser.profile.lastName}, ${act.targetUser.profile.firstName}` : 'System',
        scholarshipName: 'Account Management',
        score: null,
        decision: act.action,
        timestamp: act.createdAt,
        applicationId: null
      });
    });

    // Sort by timestamp descending
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.status(200).json(activities);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getReviewQueue,
  submitReview,
  updateApplicationStatus,
  getReviewerStats,
  getReviewerActivities
};
