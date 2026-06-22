const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth.middleware');
const { getSystemActivities } = require('../controllers/system.controller');

router.use(protect);
router.use(authorize('SUPER_ADMIN', 'ADMIN'));

router.get('/activities', getSystemActivities);

module.exports = router;
