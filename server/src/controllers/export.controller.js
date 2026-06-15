const prisma = require('../config/db');

// Utility to convert array of objects to CSV string
const generateCSV = (data, headers) => {
  const csvRows = [];
  
  // Add headers
  csvRows.push(headers.map(h => `"${h.label}"`).join(','));
  
  // Add rows
  for (const row of data) {
    const values = headers.map(header => {
      let val = row[header.key];
      // Escape quotes and wrap in quotes
      if (val === null || val === undefined) val = '';
      const stringVal = String(val).replace(/"/g, '""');
      return `"${stringVal}"`;
    });
    csvRows.push(values.join(','));
  }
  
  return csvRows.join('\n');
};

// @desc    Export applications to CSV
// @route   GET /api/export/applications
// @access  Private (Admin)
const exportApplications = async (req, res) => {
  try {
    const { status, scholarshipId } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (scholarshipId) where.scholarshipId = parseInt(scholarshipId, 10);

    const applications = await prisma.application.findMany({
      where,
      include: {
        applicant: { include: { profile: true } },
        scholarship: true
      },
      orderBy: { createdAt: 'desc' }
    });

    const headers = [
      { label: 'Application ID', key: 'id' },
      { label: 'Scholarship Name', key: 'scholarshipName' },
      { label: 'Applicant Email', key: 'email' },
      { label: 'First Name', key: 'firstName' },
      { label: 'Last Name', key: 'lastName' },
      { label: 'Status', key: 'status' },
      { label: 'Is Renewal', key: 'isRenewal' },
      { label: 'Submitted Date', key: 'submittedAt' }
    ];

    const data = applications.map(app => ({
      id: app.id,
      scholarshipName: app.scholarship?.name || 'N/A',
      email: app.applicant.email,
      firstName: app.applicant.profile?.firstName || '',
      lastName: app.applicant.profile?.lastName || '',
      status: app.status,
      isRenewal: app.isRenewal ? 'Yes' : 'No',
      submittedAt: app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : ''
    }));

    const csvData = generateCSV(data, headers);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="applications_export.csv"');
    res.status(200).send(csvData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Export disbursements to CSV
// @route   GET /api/export/disbursements
// @access  Private (Admin)
const exportDisbursements = async (req, res) => {
  try {
    const disbursements = await prisma.disbursement.findMany({
      include: {
        application: {
          include: {
            applicant: { include: { profile: true } },
            scholarship: true
          }
        }
      },
      orderBy: { scheduledDate: 'desc' }
    });

    const headers = [
      { label: 'Disbursement ID', key: 'id' },
      { label: 'Scholarship Name', key: 'scholarshipName' },
      { label: 'Applicant Name', key: 'applicantName' },
      { label: 'Amount', key: 'amount' },
      { label: 'Status', key: 'status' },
      { label: 'Scheduled Date', key: 'scheduledDate' },
      { label: 'Disbursed Date', key: 'disbursedDate' },
      { label: 'Reference Number', key: 'referenceNumber' }
    ];

    const data = disbursements.map(d => ({
      id: d.id,
      scholarshipName: d.application.scholarship?.name || 'N/A',
      applicantName: d.application.applicant.profile ? `${d.application.applicant.profile.lastName}, ${d.application.applicant.profile.firstName}` : d.application.applicant.email,
      amount: d.amount,
      status: d.status,
      scheduledDate: d.scheduledDate ? new Date(d.scheduledDate).toLocaleDateString() : '',
      disbursedDate: d.disbursedDate ? new Date(d.disbursedDate).toLocaleDateString() : '',
      referenceNumber: d.referenceNumber || ''
    }));

    const csvData = generateCSV(data, headers);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="disbursements_export.csv"');
    res.status(200).send(csvData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = { exportApplications, exportDisbursements };
