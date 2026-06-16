const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth.middleware');
const {
  getAllUsers,
  getStats,
  createUser,
  updateUser,
  toggleUserActive,
  deleteUser
} = require('../controllers/superadmin.controller');

// All routes require Super Admin authentication
router.use(protect, authorize('SUPER_ADMIN'));

router.get('/stats', getStats);
router.get('/users', getAllUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.put('/users/:id/toggle', toggleUserActive);
router.delete('/users/:id', deleteUser);

module.exports = router;
