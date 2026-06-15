const express = require('express');
const router = express.Router();
const { 
  startApplication, 
  uploadDocument, 
  submitApplication, 
  getMyApplications,
  getApplicationById,
  getApplicationHistory
} = require('../controllers/application.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

router.use(protect); // All routes require auth

router.get('/my-applications', authorize('APPLICANT'), getMyApplications);
router.post('/:scholarshipId', authorize('APPLICANT'), startApplication);
router.post('/:id/documents', authorize('APPLICANT'), upload.single('file'), uploadDocument);
router.post('/:id/submit', authorize('APPLICANT'), submitApplication);
router.get('/:id/history', getApplicationHistory);
router.get('/:id', getApplicationById);

module.exports = router;
