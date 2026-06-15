const express = require('express');
const router = express.Router();
const { getProfile, upsertProfile } = require('../controllers/profile.controller');
const { protect } = require('../middlewares/auth.middleware');

router.route('/')
  .post(protect, upsertProfile);

router.get('/me', protect, getProfile);

module.exports = router;
