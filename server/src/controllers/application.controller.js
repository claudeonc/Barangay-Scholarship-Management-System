const prisma = require('../config/db');

// @desc    Start or Get Application for Scholarship
// @route   POST /api/applications/:scholarshipId
// @access  Private (Applicant)
const startApplication = async (req, res) => {
  try {
    const scholarshipId = parseInt(req.params.scholarshipId, 10);
    const userId = req.user.id;

    // Check if scholarship exists
    const scholarship = await prisma.scholarship.findUnique({ where: { id: scholarshipId } });
    if (!scholarship) return res.status(404).json({ message: 'Scholarship not found' });

    // Removed profile check to allow creating DRAFT and showing profile completion UI in frontend

    let application = await prisma.application.findUnique({
      where: {
        applicantId_scholarshipId_isRenewal: {
          applicantId: userId,
          scholarshipId,
          isRenewal: false
        }
      }
    });

    if (!application) {
      try {
        application = await prisma.application.create({
          data: {
            applicantId: userId,
            scholarshipId,
            isRenewal: false,
            status: 'DRAFT',
            submittedAt: null
          }
        });
      } catch (error) {
        if (error.code === 'P2002') {
          // React Strict Mode double-fire race condition caught, fetch the one created by the other request
          application = await prisma.application.findUnique({
            where: {
              applicantId_scholarshipId_isRenewal: {
                applicantId: userId,
                scholarshipId,
                isRenewal: false
              }
            }
          });
        } else {
          throw error;
        }
      }
    }

    // Always sync documents from ApplicantProfile if status is DRAFT
    if (application && application.status === 'DRAFT') {
      const profile = await prisma.applicantProfile.findUnique({
        where: { userId },
        include: { documents: true }
      });

      if (profile && profile.documents && profile.documents.length > 0) {
        // Clear existing docs for this app to replace with latest from profile
        await prisma.document.deleteMany({
          where: { applicationId: application.id }
        });

        const docsToCreate = profile.documents.map(doc => ({
          applicationId: application.id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          fileUrl: doc.fileUrl,
          fileSize: doc.fileSize,
          mimeType: doc.mimeType
        }));
        await prisma.document.createMany({ data: docsToCreate });
      }
    }

    res.status(200).json(application);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Upload document for application
// @route   POST /api/applications/:id/documents
// @access  Private (Applicant)
const uploadDocument = async (req, res) => {
  try {
    const applicationId = parseInt(req.params.id, 10);
    const documentType = req.body.type; // e.g. BIRTH_CERTIFICATE, REPORT_CARD

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    if (!documentType) {
      return res.status(400).json({ message: 'Please specify document type' });
    }

    // Verify application belongs to user
    const application = await prisma.application.findFirst({
      where: { id: applicationId, applicantId: req.user.id }
    });

    if (!application) return res.status(404).json({ message: 'Application not found' });
    if (application.status !== 'DRAFT') return res.status(400).json({ message: 'Cannot upload to submitted application' });

    // Delete existing document of this type if any
    const existingDoc = await prisma.document.findFirst({
      where: { applicationId, documentType }
    });

    if (existingDoc) {
      await prisma.document.delete({ where: { id: existingDoc.id } });
      // Note: Ideally delete the physical file too, simplified for now
    }

    // Create new document record
    const document = await prisma.document.create({
      data: {
        applicationId,
        documentType,
        fileName: req.file.originalname,
        fileUrl: `/uploads/${req.file.filename}`,
        fileSize: req.file.size,
        mimeType: req.file.mimetype
      }
    });

    res.status(201).json(document);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Submit application
// @route   POST /api/applications/:id/submit
// @access  Private (Applicant)
const submitApplication = async (req, res) => {
  try {
    const applicationId = parseInt(req.params.id, 10);

    const application = await prisma.application.findFirst({
      where: { id: applicationId, applicantId: req.user.id }
    });

    if (!application) return res.status(404).json({ message: 'Application not found' });
    if (application.status !== 'DRAFT') return res.status(400).json({ message: 'Application already submitted' });

    // Ensure documents exist (naive check)
    const docs = await prisma.document.findMany({ where: { applicationId } });
    if (docs.length === 0) return res.status(400).json({ message: 'Please upload required documents' });

    // Submit
    const updatedApplication = await prisma.application.update({
      where: { id: applicationId },
      data: { status: 'SUBMITTED', submittedAt: new Date() }
    });

    // Log status history
    await prisma.statusHistory.create({
      data: {
        applicationId,
        fromStatus: 'DRAFT',
        toStatus: 'SUBMITTED',
        reason: 'Application submitted by user',
        changedBy: req.user.id
      }
    });

    res.status(200).json(updatedApplication);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get user's applications
// @route   GET /api/applications/my-applications
// @access  Private (Applicant)
const getMyApplications = async (req, res) => {
  try {
    const applications = await prisma.application.findMany({
      where: { applicantId: req.user.id },
      include: {
        scholarship: true,
        documents: true
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.status(200).json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get specific application
// @route   GET /api/applications/:id
// @access  Private
const getApplicationById = async (req, res) => {
  try {
    const application = await prisma.application.findUnique({
      where: { id: parseInt(req.params.id, 10) },
      include: {
        scholarship: true,
        documents: true,
        applicant: { 
          include: { 
            profile: {
              include: { documents: true }
            } 
          } 
        },
        reviews: {
          include: {
            reviewer: {
              include: {
                profile: true
              }
            }
          }
        }
      }
    });

    if (!application) return res.status(404).json({ message: 'Application not found' });

    // Authorization check
    if (application.applicantId !== req.user.id && req.user.role === 'APPLICANT') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.status(200).json(application);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get application status history
// @route   GET /api/applications/:id/history
// @access  Private
const getApplicationHistory = async (req, res) => {
  try {
    const applicationId = parseInt(req.params.id, 10);
    const application = await prisma.application.findFirst({
      where: { id: applicationId }
    });

    if (!application) return res.status(404).json({ message: 'Application not found' });

    // Authorization check
    if (application.applicantId !== req.user.id && req.user.role === 'APPLICANT') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const history = await prisma.statusHistory.findMany({
      where: { applicationId },
      orderBy: { changedAt: 'asc' }
    });

    res.status(200).json(history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  startApplication,
  uploadDocument,
  submitApplication,
  getMyApplications,
  getApplicationById,
  getApplicationHistory
};
