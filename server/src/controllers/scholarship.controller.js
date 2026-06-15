const prisma = require('../config/db');

// @desc    Get all active scholarships
// @route   GET /api/scholarships
// @access  Public
const getScholarships = async (req, res) => {
  try {
    const { isActive } = req.query;
    
    const filter = {};
    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    const scholarships = await prisma.scholarship.findMany({
      where: filter,
      include: {
        criteria: true,
      },
      orderBy: {
        createdAt: 'desc',
      }
    });

    res.status(200).json(scholarships);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get single scholarship
// @route   GET /api/scholarships/:id
// @access  Public
const getScholarshipById = async (req, res) => {
  try {
    const scholarship = await prisma.scholarship.findUnique({
      where: { id: parseInt(req.params.id, 10) },
      include: {
        criteria: true,
      },
    });

    if (!scholarship) {
      return res.status(404).json({ message: 'Scholarship not found' });
    }

    res.status(200).json(scholarship);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getScholarships,
  getScholarshipById,
};
