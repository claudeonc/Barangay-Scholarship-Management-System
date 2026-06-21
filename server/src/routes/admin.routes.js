const express = require('express');
const router = express.Router();
const { 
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
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

// Developer Tool: Reset DB (Unprotected for easy testing)
router.get('/reset-db', resetDatabase);

router.use(protect);
router.use(authorize('ADMIN')); // Strictly Admins only

router.get('/stats', getStats);
router.get('/scholarships', getAdminScholarships);
router.post('/scholarships', createScholarship);
router.put('/scholarships/:id', updateScholarship);
router.put('/scholarships/:id/toggle', toggleScholarshipStatus);
router.post('/scholarships/:id/deposit', depositFunds);
router.delete('/scholarships/:id', deleteScholarship);
router.get('/disbursements/pending', getPendingDisbursements);
router.get('/disbursements/processing', getProcessingDisbursements);
router.post('/disbursements', releaseDisbursement);
router.post('/disbursements/:id/release', completeDisbursement);

module.exports = router;
