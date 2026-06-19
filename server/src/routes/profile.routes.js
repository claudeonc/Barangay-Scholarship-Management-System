const express = require('express');
const router = express.Router();
const { getProfile, upsertProfile, uploadProfileDocument } = require('../controllers/profile.controller');
const { protect } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

router.route('/')
  .post(protect, upsertProfile);

router.post('/documents', protect, upload.single('file'), uploadProfileDocument);

router.get('/me', protect, getProfile);

module.exports = router;
