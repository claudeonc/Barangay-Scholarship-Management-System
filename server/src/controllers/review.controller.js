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
    const validStatuses = ['APPROVED', 'REJECTED', 'NEEDS_REVISION', 'WAITLISTED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const application = await prisma.application.update({
      where: { id: applicationId },
      data: { status }
    });

    await prisma.statusHistory.create({
      data: {
        applicationId,
        toStatus: status,
        reason: remarks || `Status updated to ${status}`,
        changedBy: reviewerId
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

module.exports = {
  getReviewQueue,
  submitReview,
  updateApplicationStatus,
  getReviewerStats
};
