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

    // Attach fundingBalance manually
    const scholarshipBalances = await prisma.$queryRaw`SELECT id, "fundingBalance" FROM "Scholarship"`;
    
    const scholarshipsWithBalance = scholarships.map(schol => {
      const balanceRecord = scholarshipBalances.find(sb => sb.id === schol.id);
      return {
        ...schol,
        fundingBalance: balanceRecord ? balanceRecord.fundingBalance : 0
      };
    });

    res.status(200).json(scholarshipsWithBalance);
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

    // Attach fundingBalance manually
    const balanceQuery = await prisma.$queryRaw`SELECT "fundingBalance" FROM "Scholarship" WHERE id = ${scholarship.id}`;
    if (balanceQuery && balanceQuery.length > 0) {
      scholarship.fundingBalance = balanceQuery[0].fundingBalance;
    } else {
      scholarship.fundingBalance = 0;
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
