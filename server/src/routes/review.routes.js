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

// Allow Super Admin just for activities
router.get('/activities', authorize('REVIEWER', 'ADMIN', 'SUPER_ADMIN'), getReviewerActivities);

router.use(authorize('REVIEWER', 'ADMIN')); // Only Reviewers and Admins

router.get('/stats', getReviewerStats);
router.get('/queue', getReviewQueue);
router.post('/:applicationId', submitReview);
router.put('/:applicationId/status', updateApplicationStatus);

module.exports = router;
