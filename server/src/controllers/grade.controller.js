const prisma = require('../config/db');

// @desc    Submit semester grades
// @route   POST /api/grades
// @access  Private (Applicant)
const submitGrades = async (req, res) => {
  try {
    const { applicationId, semester, gwa } = req.body;
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const application = await prisma.application.findUnique({
      where: { id: parseInt(applicationId, 10) },
      include: { scholarship: { include: { criteria: true } } }
    });

    if (!application) return res.status(404).json({ message: 'Application not found' });
    if (application.applicantId !== req.user.id) return res.status(403).json({ message: 'Not authorized' });
    if (application.status !== 'APPROVED' && application.status !== 'DISBURSED') {
      return res.status(400).json({ message: 'Application must be approved to submit grades' });
    }

    const minGwa = application.scholarship.criteria?.minGwa || 2.5; // Default if not set
    const numericGwa = parseFloat(gwa);
    const isAtRisk = numericGwa > minGwa; // Higher numeric GWA in PH means lower grades

    const gradeSubmission = await prisma.gradeSubmission.create({
      data: {
        applicationId: application.id,
        semester,
        gwa: numericGwa,
        fileUrl,
        isAtRisk
      }
    });

    // Update the applicant's profile with the new GWA
    await prisma.applicantProfile.update({
      where: { userId: req.user.id },
      data: { gwa: numericGwa }
    });

    if (isAtRisk) {
      // Notify Admin
      const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
      const adminNotifs = admins.map(admin => ({
        userId: admin.id,
        title: 'Scholar At-Risk Flagged',
        message: `A scholar for ${application.scholarship.name} submitted a GWA of ${numericGwa}, falling below the required ${minGwa}.`,
        link: '/admin/grades/at-risk'
      }));
      await prisma.notification.createMany({ data: adminNotifs });
      
      // Notify Applicant
      await prisma.notification.create({
        data: {
          userId: req.user.id,
          title: 'Academic Warning',
          message: `Your submitted GWA (${numericGwa}) is below the required minimum (${minGwa}) for your scholarship. Please contact the administrator.`
        }
      });
    }

    res.status(201).json(gradeSubmission);
  } catch (error) {
    console.error(error);
    if (error.code === 'P2002') return res.status(400).json({ message: 'Grades already submitted for this semester' });
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get at-risk scholars
// @route   GET /api/grades/at-risk
// @access  Private (Admin)
const getAtRiskScholars = async (req, res) => {
  try {
    const atRisk = await prisma.gradeSubmission.findMany({
      where: { isAtRisk: true },
      include: {
        application: {
          include: {
            applicant: { include: { profile: true } },
            scholarship: { include: { criteria: true } }
          }
        }
      },
      orderBy: { submittedAt: 'desc' }
    });
    res.status(200).json(atRisk);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Dismiss at-risk flag
// @route   PATCH /api/grades/:id/dismiss
// @access  Private (Admin)
const dismissAtRisk = async (req, res) => {
  try {
    const gradeSubmissionId = parseInt(req.params.id, 10);
    const updated = await prisma.gradeSubmission.update({
      where: { id: gradeSubmissionId },
      data: { isAtRisk: false }
    });
    res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get grade history for applicant
// @route   GET /api/grades/history
// @access  Private (Applicant)
const getGradeHistory = async (req, res) => {
  try {
    const grades = await prisma.gradeSubmission.findMany({
      where: { application: { applicantId: req.user.id } },
      include: { application: { include: { scholarship: true } } },
      orderBy: { submittedAt: 'desc' }
    });
    res.status(200).json(grades);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Revoke scholarship due to academic failure
// @route   PATCH /api/grades/:id/revoke
// @access  Private (Admin)
const revokeScholarship = async (req, res) => {
  try {
    const gradeSubmissionId = parseInt(req.params.id, 10);
    const submission = await prisma.gradeSubmission.findUnique({
      where: { id: gradeSubmissionId },
      include: { application: { include: { scholarship: true } } }
    });

    if (!submission) return res.status(404).json({ message: 'Grade submission not found' });

    // Mark application as REJECTED
    await prisma.application.update({
      where: { id: submission.applicationId },
      data: { status: 'REJECTED' }
    });

    await prisma.statusHistory.create({
      data: {
        applicationId: submission.applicationId,
        toStatus: 'REJECTED',
        changedBy: req.user.id,
        reason: 'Scholarship revoked due to academic standing.'
      }
    });

    // Dismiss the at-risk flag
    await prisma.gradeSubmission.update({
      where: { id: gradeSubmissionId },
      data: { isAtRisk: false }
    });

    // Notify the applicant
    await prisma.notification.create({
      data: {
        userId: submission.application.applicantId,
        title: 'Scholarship Revoked',
        message: `Your scholarship for ${submission.application.scholarship.name} has been revoked due to academic standing.`,
      }
    });

    res.status(200).json({ message: 'Scholarship revoked successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = { submitGrades, getAtRiskScholars, dismissAtRisk, getGradeHistory, revokeScholarship };
