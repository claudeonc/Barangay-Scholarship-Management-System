const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth.middleware');
const {
  getAllUsers,
  getStats,
  createUser,
  updateUser,
  toggleUserActive,
  deleteUser,
  getDeletedUsers,
  restoreUser,
  permanentDeleteUser,
  cancelApprovalRequest,
  requestPasswordView
} = require('../controllers/superadmin.controller');

// All routes require Super Admin authentication
router.use(protect, authorize('SUPER_ADMIN'));

router.get('/stats', getStats);
router.get('/users/deleted', getDeletedUsers);
router.get('/users', getAllUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.put('/users/:id/restore', restoreUser);
router.put('/users/:id/toggle', toggleUserActive);
router.post('/users/:id/request-password-view', requestPasswordView);
router.delete('/users/:id/permanent', permanentDeleteUser);
router.delete('/users/:id/cancel-request', cancelApprovalRequest);
router.delete('/users/:id', deleteUser);

module.exports = router;
