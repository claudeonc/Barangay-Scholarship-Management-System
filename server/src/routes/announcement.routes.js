const express = require('express');
const router = express.Router();
const { getAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement } = require('../controllers/announcement.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

router.get('/', getAnnouncements);
router.post('/', protect, authorize('ADMIN', 'SUPER_ADMIN'), createAnnouncement);
router.put('/:id', protect, authorize('ADMIN', 'SUPER_ADMIN'), updateAnnouncement);
router.delete('/:id', protect, authorize('ADMIN', 'SUPER_ADMIN'), deleteAnnouncement);

module.exports = router;
