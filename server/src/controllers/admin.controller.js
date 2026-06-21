const prisma = require('../config/db'); // Trigger restart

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

// @desc    Get all scholarships for admin (filtered by adminId if ADMIN)
// @route   GET /api/admin/scholarships
// @access  Private (Admin)
const getAdminScholarships = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'ADMIN') {
      where.adminId = req.user.id;
    }
    
    const scholarships = await prisma.scholarship.findMany({
      where,
      include: { criteria: true, applications: true }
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

// @desc    Create a new scholarship
// @route   POST /api/admin/scholarships
// @access  Private (Admin)
const createScholarship = async (req, res) => {
  try {
    const { 
      name, description, slots, allowanceAmount, disbursementFrequency,
      applicationStart, applicationEnd,
      minGwa, maxIncome
    } = req.body;

    const scholarship = await prisma.scholarship.create({
      data: {
        name,
        description,
        slots: parseInt(slots, 10),
        allowanceAmount: parseFloat(allowanceAmount),
        disbursementFrequency: disbursementFrequency || 'ONE_TIME',
        applicationStart: new Date(applicationStart),
        applicationEnd: new Date(applicationEnd),
        isActive: true,
        adminId: req.user.id,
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
      name, description, slots, allowanceAmount, disbursementFrequency,
      applicationStart, applicationEnd,
      minGwa, maxIncome
    } = req.body;

    const scholarshipExists = await prisma.scholarship.findUnique({ where: { id } });
    if (!scholarshipExists) {
      return res.status(404).json({ message: 'Scholarship not found' });
    }

    if (req.user.role === 'ADMIN' && scholarshipExists.adminId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to modify this scholarship' });
    }

    const updatedScholarship = await prisma.scholarship.update({
      where: { id },
      data: {
        name,
        description,
        slots: parseInt(slots, 10),
        allowanceAmount: parseFloat(allowanceAmount),
        disbursementFrequency: disbursementFrequency || 'ONE_TIME',
        applicationStart: new Date(applicationStart),
        applicationEnd: new Date(applicationEnd),
        criteria: {
          upsert: {
            create: {
              minGwa: parseFloat(minGwa),
              maxMonthlyIncome: parseFloat(maxIncome)
            },
            update: {
              minGwa: parseFloat(minGwa),
              maxMonthlyIncome: parseFloat(maxIncome)
            }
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

    if (req.user.role === 'ADMIN' && scholarship.adminId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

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

// @desc    Deposit funds to a scholarship
// @route   POST /api/admin/scholarships/:id/deposit
// @access  Private (Admin)
const depositFunds = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { amount } = req.body;

    const scholarship = await prisma.scholarship.findUnique({ where: { id } });
    if (!scholarship) return res.status(404).json({ message: 'Scholarship not found' });

    if (req.user.role === 'ADMIN' && scholarship.adminId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Use raw SQL because Prisma client may not have fundingBalance generated yet
    await prisma.$executeRaw`UPDATE "Scholarship" SET "fundingBalance" = "fundingBalance" + ${parseFloat(amount)} WHERE id = ${id}`;

    const updated = await prisma.scholarship.findUnique({ where: { id } });
    res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get all approved applications for disbursement
// @route   GET /api/admin/disbursements/pending
const getPendingDisbursements = async (req, res) => {
  try {
    // Fetch applications
    const applications = await prisma.application.findMany({
      where: { status: 'APPROVED' },
      include: {
        applicant: { include: { profile: true } },
        scholarship: true,
        disbursement: true
      }
    });

    // Attach fundingBalance manually to bypass stale Prisma Client issues
    const scholarshipBalances = await prisma.$queryRaw`SELECT id, "fundingBalance" FROM "Scholarship"`;
    
    const applicationsWithBalance = applications.map(app => {
      const balanceRecord = scholarshipBalances.find(sb => sb.id === app.scholarshipId);
      const bal = balanceRecord ? balanceRecord.fundingBalance : 0;
      return {
        ...app,
        scholarship: {
          ...app.scholarship,
          fundingBalance: Number(bal)
        }
      };
    });

    res.status(200).json(applicationsWithBalance);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Get all PROCESSING disbursements
// @route   GET /api/admin/disbursements/processing
// @access  Private (Admin)
const getProcessingDisbursements = async (req, res) => {
  try {
    const disbursements = await prisma.disbursement.findMany({
      where: { 
        disbursementStatus: {
          in: ['PENDING', 'PROCESSING']
        }
      },
      include: {
        application: {
          include: {
            applicant: { include: { profile: true } }
          }
        },
        scholarship: true
      }
    });

    res.status(200).json(disbursements);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Create a disbursement record
// @route   POST /api/admin/disbursements
// @access  Private (Admin)
const releaseDisbursement = async (req, res) => {
  try {
    const { applicationId, amount } = req.body;

    const application = await prisma.application.findUnique({
      where: { id: parseInt(applicationId, 10) },
      include: { scholarship: true, gradeSubmissions: true }
    });

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check if the applicant is at risk
    const isAtRisk = application.gradeSubmissions?.some(submission => submission.isAtRisk);
    if (isAtRisk) {
      return res.status(400).json({ message: 'Applicant is flagged as At-Risk. Cannot release disbursement.' });
    }

    // Check funding balance using raw SQL since Prisma client may not have fundingBalance generated
    const balanceResult = await prisma.$queryRaw`SELECT "fundingBalance" FROM "Scholarship" WHERE id = ${application.scholarshipId}`;
    const currentBalance = balanceResult[0]?.fundingBalance || 0;

    if (currentBalance < parseFloat(amount)) {
      return res.status(400).json({ message: 'Insufficient scholarship funds' });
    }

    const disbursement = await prisma.$transaction(async (tx) => {
      // Deduct from scholarship balance using raw SQL
      await tx.$executeRaw`UPDATE "Scholarship" SET "fundingBalance" = "fundingBalance" - ${parseFloat(amount)} WHERE id = ${application.scholarshipId}`;

      const dis = await tx.disbursement.create({
        data: {
          applicationId: parseInt(applicationId, 10),
          scholarshipId: application.scholarshipId,
          amount: parseFloat(amount),
          disbursementStatus: 'PENDING',
          paymentMethod: 'TBD'
        }
      });

      await tx.application.update({
        where: { id: parseInt(applicationId, 10) },
        data: { status: 'DISBURSED' }
      });

      await tx.statusHistory.create({
        data: {
          applicationId: parseInt(applicationId, 10),
          fromStatus: application.status,
          toStatus: 'DISBURSED',
          changedBy: req.user.id,
          reason: 'Initial allowance released.'
        }
      });

      await tx.notification.create({
        data: {
          userId: application.applicantId,
          title: 'Funds Ready for Withdrawal',
          message: `Your scholarship allowance of ₱${parseFloat(amount).toLocaleString()} is ready. Please provide your payment details to withdraw.`,
          link: '/applicant/disbursements'
        }
      });

      return dis;
    });

    res.status(201).json(disbursement);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

// @desc    Finalize a disbursement (mark as RELEASED)
// @route   POST /api/admin/disbursements/:id/release
// @access  Private (Admin)
const completeDisbursement = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    
    const disbursement = await prisma.disbursement.update({
      where: { id },
      data: {
        disbursementStatus: 'RELEASED',
        releasedAt: new Date()
      }
    });

    res.status(200).json(disbursement);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Server Error' });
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

    if (req.user.role === 'ADMIN' && scholarship.adminId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (scholarship._count.applications > 0) {
      return res.status(400).json({ message: 'Cannot delete scholarship with existing applications. Deactivate it instead.' });
    }

    // Delete related criteria first (if any)
    await prisma.eligibilityCriteria.deleteMany({ where: { scholarshipId: id } });
    await prisma.scholarship.delete({ where: { id } });

    res.status(200).json({ message: 'Scholarship deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Server Error' });
  }
};

const resetDatabase = async (req, res) => {
  try {
    await prisma.notification.deleteMany({});
    await prisma.disbursement.deleteMany({});
    await prisma.application.updateMany({
      where: { status: 'DISBURSED' },
      data: { status: 'APPROVED' }
    });
    await prisma.statusHistory.deleteMany({
      where: { toStatus: 'DISBURSED' }
    });
    await prisma.$executeRawUnsafe(`UPDATE "Scholarship" SET "fundingBalance" = 0`);
    res.json({ message: 'All notifications, disbursements, and balances cleared!' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getStats,
  getAdminScholarships,
  createScholarship,
  updateScholarship,
  toggleScholarshipStatus,
  depositFunds,
  getPendingDisbursements,
  getProcessingDisbursements,
  completeDisbursement,
  deleteScholarship,
  resetDatabase,
  releaseDisbursement
};
