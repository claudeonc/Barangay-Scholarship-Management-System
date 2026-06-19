const express = require('express');
const router = express.Router();
const { submitGrades, getAtRiskScholars, dismissAtRisk, getGradeHistory, revokeScholarship } = require('../controllers/grade.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

router.use(protect);

router.post('/', authorize('APPLICANT'), upload.single('file'), submitGrades);
router.get('/history', authorize('APPLICANT'), getGradeHistory);
router.get('/at-risk', authorize('ADMIN'), getAtRiskScholars);
router.patch('/:id/dismiss', authorize('ADMIN'), dismissAtRisk);
router.patch('/:id/revoke', authorize('ADMIN'), revokeScholarship);

module.exports = router;
