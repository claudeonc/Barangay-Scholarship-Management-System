const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// @desc    Get all disbursements for the logged in applicant
// @route   GET /api/applicant/disbursements
// @access  Private (Applicant)
const getMyDisbursements = async (req, res) => {
  try {
    const disbursements = await prisma.disbursement.findMany({
      where: {
        application: {
          applicantId: req.user.id
        }
      },
      include: {
        scholarship: true,
        application: true
      },
      orderBy: { releasedAt: 'desc' }
    });

    res.status(200).json(disbursements);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Register one-time payment details in ApplicantProfile
// @route   PUT /api/applicant/disbursements/payment-details
// @access  Private (Applicant)
const updatePaymentDetails = async (req, res) => {
  try {
    const { paymentMethod, accountName, accountNumber } = req.body;

    const profile = await prisma.applicantProfile.upsert({
      where: { userId: req.user.id },
      update: {
        paymentMethod,
        accountName,
        accountNumber
      },
      create: {
        userId: req.user.id,
        firstName: req.user.firstName || '',
        lastName: req.user.lastName || '',
        paymentMethod,
        accountName,
        accountNumber
      }
    });

    res.status(200).json(profile);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Request withdrawal of a pending disbursement
// @route   POST /api/applicant/disbursements/:id/withdraw
// @access  Private (Applicant)
const withdrawDisbursement = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { paymentMethod, accountName, accountNumber } = req.body;

    const disbursement = await prisma.disbursement.findUnique({
      where: { id },
      include: { application: true }
    });

    if (!disbursement || disbursement.application.applicantId !== req.user.id) {
      return res.status(404).json({ message: 'Disbursement not found' });
    }

    if (disbursement.disbursementStatus !== 'PENDING') {
      return res.status(400).json({ message: 'Disbursement is not pending withdrawal' });
    }

    const updated = await prisma.disbursement.update({
      where: { id },
      data: {
        disbursementStatus: 'PROCESSING',
        paymentMethod,
        accountName,
        accountNumber
      }
    });

    res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  getMyDisbursements,
  updatePaymentDetails,
  withdrawDisbursement
};
