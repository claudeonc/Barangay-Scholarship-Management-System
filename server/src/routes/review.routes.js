const express = require('express');
const router = express.Router();
const { 
  getReviewQueue,
  submitReview,
  updateApplicationStatus,
  getReviewerStats,
  getReviewerActivities
} = require('../controllers/review.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

router.use(protect);
router.use(authorize('REVIEWER', 'ADMIN')); // Only Reviewers and Admins

router.get('/stats', getReviewerStats);
router.get('/activities', getReviewerActivities);
router.get('/queue', getReviewQueue);
router.post('/:applicationId', submitReview);
router.put('/:applicationId/status', updateApplicationStatus);

module.exports = router;
