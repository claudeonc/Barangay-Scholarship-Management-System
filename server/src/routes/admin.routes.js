const express = require('express');
const router = express.Router();
const { 
  getStats, 
  createScholarship, 
  updateScholarship,
  toggleScholarshipStatus,
  getPendingDisbursements,
  releaseDisbursement,
  deleteScholarship
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

router.use(protect);
router.use(authorize('ADMIN')); // Strictly Admins only

router.get('/stats', getStats);
router.post('/scholarships', createScholarship);
router.put('/scholarships/:id', updateScholarship);
router.put('/scholarships/:id/toggle', toggleScholarshipStatus);
router.delete('/scholarships/:id', deleteScholarship);
router.get('/disbursements/pending', getPendingDisbursements);
router.post('/disbursements', releaseDisbursement);

module.exports = router;
