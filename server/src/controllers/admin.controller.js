const prisma = require('../config/db');

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
// @access  Private (Admin)
const getStats = async (req, res) => {
  try {
    const totalApplicants = await prisma.user.count({ where: { role: 'APPLICANT' } });
    const totalApplications = await prisma.application.count({ where: { status: { not: 'DRAFT' } } });
    const approvedApplications = await prisma.application.count({ where: { status: 'APPROVED' } });
    const totalScholarships = await prisma.scholarship.count();

    res.status(200).json({
      totalApplicants,
      totalApplications,
      approvedApplications,
      totalScholarships
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Create a new scholarship
// @route   POST /api/admin/scholarships
// @access  Private (Admin)
const createScholarship = async (req, res) => {
  try {
    const { 
      name, description, slots, allowanceAmount, 
      applicationStart, applicationEnd,
      minGwa, maxIncome
    } = req.body;

    const scholarship = await prisma.scholarship.create({
      data: {
        name,
        description,
        slots: parseInt(slots, 10),
        allowanceAmount: parseFloat(allowanceAmount),
        applicationStart: new Date(applicationStart),
        applicationEnd: new Date(applicationEnd),
        isActive: true,
        criteria: {
          create: {
            minGwa: parseFloat(minGwa),
            maxMonthlyIncome: parseFloat(maxIncome)
          }
        }
      },
      include: { criteria: true }
    });

    res.status(201).json(scholarship);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update a scholarship
// @route   PUT /api/admin/scholarships/:id
// @access  Private (Admin)
const updateScholarship = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { 
      name, description, slots, allowanceAmount, 
      applicationStart, applicationEnd,
      minGwa, maxIncome
    } = req.body;

    const scholarshipExists = await prisma.scholarship.findUnique({ where: { id } });
    if (!scholarshipExists) {
      return res.status(404).json({ message: 'Scholarship not found' });
    }

    const updatedScholarship = await prisma.scholarship.update({
      where: { id },
      data: {
        name,
        description,
        slots: parseInt(slots, 10),
        allowanceAmount: parseFloat(allowanceAmount),
        applicationStart: new Date(applicationStart),
        applicationEnd: new Date(applicationEnd),
        criteria: {
          update: {
            minGwa: parseFloat(minGwa),
            maxMonthlyIncome: parseFloat(maxIncome)
          }
        }
      },
      include: { criteria: true }
    });

    res.status(200).json(updatedScholarship);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Toggle scholarship active status
// @route   PUT /api/admin/scholarships/:id/toggle
// @access  Private (Admin)
const toggleScholarshipStatus = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const scholarship = await prisma.scholarship.findUnique({ where: { id } });
    
    if (!scholarship) return res.status(404).json({ message: 'Not found' });

    const updated = await prisma.scholarship.update({
      where: { id },
      data: { isActive: !scholarship.isActive }
    });

    res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get all approved applications for disbursement
// @route   GET /api/admin/disbursements/pending
// @access  Private (Admin)
const getPendingDisbursements = async (req, res) => {
  try {
    // Get all APPROVED applications that don't have a COMPLETED disbursement yet
    const applications = await prisma.application.findMany({
      where: { status: 'APPROVED' },
      include: {
        applicant: { include: { profile: true } },
        scholarship: true,
        disbursement: true
      }
    });

    // Filter those that need disbursement (simplified: just showing all approved for now)
    res.status(200).json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Create a disbursement record
// @route   POST /api/admin/disbursements
// @access  Private (Admin)
const releaseDisbursement = async (req, res) => {
  try {
    const { applicationId, amount, remarks } = req.body;
    const adminId = req.user.id;

    const disbursement = await prisma.disbursement.create({
      data: {
        applicationId: parseInt(applicationId, 10),
        amount: parseFloat(amount),
        processedById: adminId,
        status: 'COMPLETED',
        remarks
      }
    });

    res.status(201).json(disbursement);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Delete a scholarship
// @route   DELETE /api/admin/scholarships/:id
// @access  Private (Admin)
const deleteScholarship = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const scholarship = await prisma.scholarship.findUnique({
      where: { id },
      include: { _count: { select: { applications: true } } }
    });
    
    if (!scholarship) return res.status(404).json({ message: 'Not found' });

    if (scholarship._count.applications > 0) {
      return res.status(400).json({ message: 'Cannot delete scholarship with existing applications. Deactivate it instead.' });
    }

    // Delete related criteria first (if any)
    await prisma.eligibilityCriteria.deleteMany({ where: { scholarshipId: id } });
    await prisma.scholarship.delete({ where: { id } });

    res.status(200).json({ message: 'Scholarship deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getStats,
  createScholarship,
  updateScholarship,
  toggleScholarshipStatus,
  getPendingDisbursements,
  releaseDisbursement,
  deleteScholarship
};
