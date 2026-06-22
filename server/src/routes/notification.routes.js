const express = require('express');
const router = express.Router();
const { getNotifications, markAsRead, approveAction, rejectAction } = require('../controllers/notification.controller');
const { protect } = require('../middlewares/auth.middleware');

router.use(protect);

router.get('/me', getNotifications);
router.patch('/:id/read', markAsRead);
router.post('/:id/approve', approveAction);
router.post('/:id/reject', rejectAction);

module.exports = router;
