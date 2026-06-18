const prisma = require('../config/db');

// @desc    Get current user profile
// @route   GET /api/profile/me
// @access  Private
const getProfile = async (req, res) => {
  try {
    const profile = await prisma.applicantProfile.findUnique({
      where: { userId: req.user.id },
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
    const { id, createdAt, updatedAt, userId, user, schoolYear, ...rest } = req.body;
    const profileData = { ...rest, userId: req.user.id };
    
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

module.exports = {
  getProfile,
  upsertProfile,
};
