const prisma = require('../config/db');

// @desc    Get current user profile
// @route   GET /api/profile/me
// @access  Private
const getProfile = async (req, res) => {
  try {
    const profile = await prisma.applicantProfile.findUnique({
      where: { userId: req.user.id },
      include: { documents: true }
    });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    res.status(200).json(profile);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Create or update user profile
// @route   POST /api/profile
// @access  Private
const upsertProfile = async (req, res) => {
  try {
    const { id, createdAt, updatedAt, userId, user, schoolYear, documents, ...rest } = req.body;
    const profileData = { ...rest, userId: req.user.id };

    // Name Validation
    const nameRegex = /^[A-Za-z\s\-']{2,60}$/;
    if (profileData.firstName && !nameRegex.test(profileData.firstName)) {
      return res.status(400).json({ message: 'First name must be 2-60 characters and contain only letters, hyphens, or apostrophes.' });
    }
    if (profileData.lastName && !nameRegex.test(profileData.lastName)) {
      return res.status(400).json({ message: 'Last name must be 2-60 characters and contain only letters, hyphens, or apostrophes.' });
    }
    
    // Ensure numeric fields are correctly parsed if they come as strings
    if (profileData.monthlyIncome) {
      profileData.monthlyIncome = parseFloat(profileData.monthlyIncome);
    } else if (profileData.monthlyIncome === '') {
      profileData.monthlyIncome = null;
    }

    if (profileData.numberOfSiblings) {
      profileData.numberOfSiblings = parseInt(profileData.numberOfSiblings, 10);
    } else if (profileData.numberOfSiblings === '') {
      profileData.numberOfSiblings = 0;
    }

    if (profileData.gwa) {
      profileData.gwa = parseFloat(profileData.gwa);
    } else if (profileData.gwa === '') {
      profileData.gwa = null;
    }

    // Parse dates
    if (profileData.birthDate) {
      profileData.birthDate = new Date(profileData.birthDate);
    } else if (profileData.birthDate === '') {
      profileData.birthDate = null;
    }

    const profile = await prisma.applicantProfile.upsert({
      where: { userId: req.user.id },
      update: profileData,
      create: profileData,
    });

    res.status(200).json(profile);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Upload document for profile
// @route   POST /api/profile/documents
// @access  Private (Applicant)
const uploadProfileDocument = async (req, res) => {
  try {
    const documentType = req.body.type;

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    if (!documentType) {
      return res.status(400).json({ message: 'Please specify document type' });
    }

    const profile = await prisma.applicantProfile.findUnique({
      where: { userId: req.user.id }
    });

    if (!profile) return res.status(404).json({ message: 'Profile not found. Please set up your profile first.' });

    // Delete existing document of this type for the profile if any
    const existingDoc = await prisma.document.findFirst({
      where: { profileId: profile.id, documentType }
    });

    if (existingDoc) {
      await prisma.document.delete({ where: { id: existingDoc.id } });
    }

    // Create new document record
    const document = await prisma.document.create({
      data: {
        profileId: profile.id,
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

module.exports = {
  getProfile,
  upsertProfile,
  uploadProfileDocument
};
