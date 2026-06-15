const express = require('express');
const router = express.Router();
const { exportApplications, exportDisbursements } = require('../controllers/export.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

router.use(protect);
router.use(authorize('ADMIN'));

router.get('/applications', exportApplications);
router.get('/disbursements', exportDisbursements);

module.exports = router;
