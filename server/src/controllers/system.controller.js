const prisma = require('../config/db');

// @desc    Get system activities (Super Admin actions)
// @route   GET /api/system/activities
// @access  Private (Super Admin, Admin)
const getSystemActivities = async (req, res) => {
  try {
    const activities = await prisma.systemActivity.findMany({
      include: {
        user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } },
        targetUser: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json(activities);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getSystemActivities
};
