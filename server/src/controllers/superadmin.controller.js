const bcrypt = require('bcryptjs');
const prisma = require('../config/db');

// @desc    Get all users (for account management)
// @route   GET /api/superadmin/users
// @access  Private (Super Admin)
const getAllUsers = async (req, res) => {
  try {
    const { role, search } = req.query;

    const where = { deletedAt: null };
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { profile: { firstName: { contains: search, mode: 'insensitive' } } },
        { profile: { lastName: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        plainPassword: true,
        role: true,
        isActive: true,
        createdAt: true,
        profile: {
          select: {
            firstName: true,
            lastName: true
          }
        },
        approvalRequestsRcvd: {
          select: { id: true, status: true, expiresAt: true, actionType: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const now = new Date();
    const formattedUsers = users.map(u => {
      // Find pending action requests (excluding VIEW_PASSWORD)
      const pendingActionReq = u.approvalRequestsRcvd?.find(
        req => req.status === 'PENDING' && new Date(req.expiresAt) > now && req.actionType !== 'VIEW_PASSWORD'
      );
      const hasPendingAction = !!pendingActionReq;
      
      // Find pending view password request
      const hasPendingViewPwd = u.approvalRequestsRcvd?.some(
        req => req.status === 'PENDING' && new Date(req.expiresAt) > now && req.actionType === 'VIEW_PASSWORD'
      );

      // Check if there's an approved view password request
      const hasApprovedViewPwd = u.approvalRequestsRcvd?.some(
        req => req.status === 'APPROVED' && new Date(req.expiresAt) > now && req.actionType === 'VIEW_PASSWORD'
      );

      // Redact plainPassword for ADMINs ALWAYS
      let returnedPassword = u.plainPassword;
      if (u.role === 'ADMIN') {
        returnedPassword = null;
      }

      return {
        ...u,
        plainPassword: returnedPassword,
        pendingRequest: hasPendingAction,
        pendingActionType: pendingActionReq ? pendingActionReq.actionType : null,
        pendingViewPwd: hasPendingViewPwd,
        hasApprovedViewPwd: hasApprovedViewPwd,
        approvalRequestsRcvd: undefined
      };
    });

    res.status(200).json(formattedUsers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get Super Admin dashboard stats
// @route   GET /api/superadmin/stats
// @access  Private (Super Admin)
const getStats = async (req, res) => {
  try {
    const [totalUsers, applicants, reviewers, admins, activeUsers, inactiveUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'APPLICANT' } }),
      prisma.user.count({ where: { role: 'REVIEWER' } }),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isActive: false } })
    ]);

    res.status(200).json({
      totalUsers,
      applicants,
      reviewers,
      admins,
      activeUsers,
      inactiveUsers
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Create a new user (Reviewer/Admin/Applicant)
// @route   POST /api/superadmin/users
// @access  Private (Super Admin)
const createUser = async (req, res) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;

    if (!email || !password || !firstName || !lastName || !role) {
      return res.status(400).json({ message: 'Please provide all fields' });
    }

    const validRoles = ['APPLICANT', 'REVIEWER', 'ADMIN'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        plainPassword: password,
        role,
        isEmailVerified: true,
        profile: {
          create: { firstName, lastName }
        }
      },
      select: {
        id: true,
        email: true,
        plainPassword: true,
        role: true,
        isActive: true,
        createdAt: true,
        profile: { select: { firstName: true, lastName: true } }
      }
    });

    try {
      await prisma.systemActivity.create({
        data: {
          userId: req.user.id,
          targetUserId: user.id,
          action: 'ACCOUNT_CREATED',
          details: `Created new account with role ${role}`
        }
      });
    } catch (logErr) {
      console.warn('Could not log system activity:', logErr.code);
    }

    res.status(201).json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update user details
// @route   PUT /api/superadmin/users/:id
// @access  Private (Super Admin)
const updateUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { email, password, role } = req.body;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Don't allow editing the Super Admin account
    if (user.role === 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Cannot modify Super Admin account' });
    }

    if (user.role === 'ADMIN') {
      const pending = await prisma.adminApprovalRequest.findFirst({
        where: { adminId: user.id, status: 'PENDING', expiresAt: { gt: new Date() }, actionType: { not: 'VIEW_PASSWORD' } }
      });
      if (pending) return res.status(400).json({ message: 'This admin already has a pending approval request.' });

      const actionData = {};
      if (email) actionData.email = email;
      if (role) actionData.role = role;
      if (password) actionData.password = password;

      const changes = [];
      if (email) changes.push(`Email to: ${email}`);
      if (role) changes.push(`Role to: ${role}`);
      if (password) changes.push(`Password to: ${password}`);
      const changeText = changes.length > 0 ? `\nChanges requested:\n${changes.join('\n')}` : '';

      const notif = await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Approval Required: Account Modification',
          message: `The Super Admin has requested to modify your account details.${changeText}\n\nPlease enter your password to confirm.`,
          type: 'APPROVAL_REQUEST',
          metaData: { actionType: 'UPDATE', superAdminId: req.user.id }
        }
      });

      await prisma.adminApprovalRequest.create({
        data: {
          superAdminId: req.user.id,
          adminId: user.id,
          actionType: 'UPDATE',
          actionData,
          expiresAt: new Date(Date.now() + 30 * 60000),
          notificationId: notif.id
        }
      });

      return res.status(202).json({ message: 'Approval request sent to Admin.', pendingApproval: true });
    }

    const updateData = {};
    if (email) updateData.email = email;
    if (role) updateData.role = role;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
      updateData.plainPassword = password;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        plainPassword: true,
        role: true,
        isActive: true,
        createdAt: true,
        profile: { select: { firstName: true, lastName: true } }
      }
    });

    // Log the update
    const actions = [];
    if (password) actions.push('Password Changed');
    if (role && role !== user.role) actions.push(`Role changed to ${role}`);
    if (email && email !== user.email) actions.push('Email Updated');
    
    if (actions.length > 0) {
      try {
        await prisma.systemActivity.create({
          data: {
            userId: req.user.id,
            targetUserId: id,
            action: 'ACCOUNT_UPDATED',
            details: actions.join(', ')
          }
        });
      } catch (logErr) {
        console.warn('Could not log system activity:', logErr.code);
      }
    }

    res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Toggle user active status
// @route   PUT /api/superadmin/users/:id/toggle
// @access  Private (Super Admin)
const toggleUserActive = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Cannot deactivate Super Admin' });
    }

    // If the admin is currently deactivated, allow Super Admin to reactivate them directly 
    // because a deactivated Admin cannot log in to approve the reactivation.
    if (user.role === 'ADMIN' && user.isActive) {
      const pending = await prisma.adminApprovalRequest.findFirst({
        where: { adminId: user.id, status: 'PENDING', expiresAt: { gt: new Date() }, actionType: { not: 'VIEW_PASSWORD' } }
      });
      if (pending) return res.status(400).json({ message: 'This admin already has a pending approval request.' });

      const notif = await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Approval Required: Account Status Change',
          message: `The Super Admin has requested to ${user.isActive ? 'deactivate' : 'activate'} your account. Please enter your password to confirm.`,
          type: 'APPROVAL_REQUEST',
          metaData: { actionType: 'TOGGLE_ACTIVE', superAdminId: req.user.id }
        }
      });

      await prisma.adminApprovalRequest.create({
        data: {
          superAdminId: req.user.id,
          adminId: user.id,
          actionType: 'TOGGLE_ACTIVE',
          actionData: {},
          expiresAt: new Date(Date.now() + 30 * 60000),
          notificationId: notif.id
        }
      });

      return res.status(202).json({ message: 'Approval request sent to Admin.', pendingApproval: true });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        email: true,
        plainPassword: true,
        role: true,
        isActive: true,
        createdAt: true,
        profile: { select: { firstName: true, lastName: true } }
      }
    });

    try {
      await prisma.systemActivity.create({
        data: {
          userId: req.user.id,
          targetUserId: id,
          action: updated.isActive ? 'ACCOUNT_ACTIVATED' : 'ACCOUNT_DEACTIVATED',
          details: `Account was ${updated.isActive ? 'activated' : 'deactivated'}`
        }
      });
    } catch (logErr) {
      console.warn('Could not log system activity:', logErr.code);
    }

    res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Soft Delete a user (Move to Recycle Bin)
// @route   DELETE /api/superadmin/users/:id
// @access  Private (Super Admin)
const deleteUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Cannot delete Super Admin' });
    }

    if (user.role === 'ADMIN') {
      const pending = await prisma.adminApprovalRequest.findFirst({
        where: { adminId: user.id, status: 'PENDING', expiresAt: { gt: new Date() }, actionType: { not: 'VIEW_PASSWORD' } }
      });
      if (pending) return res.status(400).json({ message: 'This admin already has a pending approval request.' });

      const notif = await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Approval Required: Move to Recycle Bin',
          message: 'The Super Admin has requested to move your account to the recycle bin. Please enter your password to confirm.',
          type: 'APPROVAL_REQUEST',
          metaData: { actionType: 'SOFT_DELETE', superAdminId: req.user.id }
        }
      });

      await prisma.adminApprovalRequest.create({
        data: {
          superAdminId: req.user.id,
          adminId: user.id,
          actionType: 'SOFT_DELETE',
          actionData: {},
          expiresAt: new Date(Date.now() + 30 * 60000),
          notificationId: notif.id
        }
      });

      return res.status(202).json({ message: 'Approval request sent to Admin.', pendingApproval: true });
    }

    // Soft delete by setting deletedAt
    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    try {
      await prisma.systemActivity.create({
        data: {
          userId: req.user.id,
          targetUserId: id,
          action: 'ACCOUNT_SOFT_DELETED',
          details: `Moved account for user ID ${id} (${user.email}) to Recycle Bin`
        }
      });
    } catch (logErr) {
      console.warn('Could not log system activity:', logErr.code);
    }

    res.status(200).json({ message: 'User moved to recycle bin successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get all soft-deleted users (Recycle Bin)
// @route   GET /api/superadmin/users/deleted
// @access  Private (Super Admin)
const getDeletedUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { deletedAt: { not: null } },
      select: {
        id: true,
        email: true,
        role: true,
        deletedAt: true,
        profile: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { deletedAt: 'desc' }
    });

    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Restore a soft-deleted user
// @route   PUT /api/superadmin/users/:id/restore
// @access  Private (Super Admin)
const restoreUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) return res.status(404).json({ message: 'User not found' });

    await prisma.user.update({
      where: { id },
      data: { deletedAt: null }
    });

    try {
      await prisma.systemActivity.create({
        data: {
          userId: req.user.id,
          targetUserId: id,
          action: 'ACCOUNT_RESTORED',
          details: `Restored account for user ID ${id} (${user.email}) from Recycle Bin`
        }
      });
    } catch (logErr) {
      console.warn('Could not log system activity:', logErr.code);
    }

    res.status(200).json({ message: 'User restored successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Permanently Delete a user
// @route   DELETE /api/superadmin/users/:id/permanent
// @access  Private (Super Admin)
const permanentDeleteUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Cannot delete Super Admin' });
    }

    if (user.role === 'ADMIN') {
      const pending = await prisma.adminApprovalRequest.findFirst({
        where: { adminId: user.id, status: 'PENDING', expiresAt: { gt: new Date() } }
      });
      if (pending) return res.status(400).json({ message: 'This admin already has a pending approval request.' });

      const notif = await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Approval Required: Permanent Deletion',
          message: 'The Super Admin has requested to permanently delete your account. This action cannot be undone. Please enter your password to confirm.',
          type: 'APPROVAL_REQUEST',
          metaData: { actionType: 'PERMANENT_DELETE', superAdminId: req.user.id }
        }
      });

      await prisma.adminApprovalRequest.create({
        data: {
          superAdminId: req.user.id,
          adminId: user.id,
          actionType: 'PERMANENT_DELETE',
          actionData: {},
          expiresAt: new Date(Date.now() + 30 * 60000),
          notificationId: notif.id
        }
      });

      return res.status(202).json({ message: 'Approval request sent to Admin.', pendingApproval: true });
    }

    // Delete related data
    await prisma.notification.deleteMany({ where: { userId: id } });
    await prisma.applicantProfile.deleteMany({ where: { userId: id } });
    await prisma.review.deleteMany({ where: { reviewerId: id } });

    // Delete application dependencies
    await prisma.document.deleteMany({ where: { application: { applicantId: id } } });
    await prisma.review.deleteMany({ where: { application: { applicantId: id } } });
    await prisma.statusHistory.deleteMany({ where: { application: { applicantId: id } } });
    await prisma.gradeSubmission.deleteMany({ where: { application: { applicantId: id } } });
    await prisma.disbursement.deleteMany({ where: { application: { applicantId: id } } });

    await prisma.application.deleteMany({ where: { applicantId: id } });
    try {
      await prisma.user.delete({ where: { id } });
    } catch (err) {
      if (err.code === 'P2025') {
        return res.status(200).json({ message: 'User permanently deleted successfully' });
      }
      throw err;
    }

    try {
      await prisma.systemActivity.create({
        data: {
          userId: req.user.id,
          targetUserId: null,
          action: 'ACCOUNT_PERMANENTLY_DELETED',
          details: `Permanently deleted account for user ID ${id} (${user.email})`
        }
      });
    } catch (logErr) {
      console.warn('Could not log system activity:', logErr.code);
    }

    res.status(200).json({ message: 'User permanently deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Cancel a pending admin approval request
// @route   DELETE /api/superadmin/users/:id/cancel-request
// @access  Private (Super Admin)
const cancelApprovalRequest = async (req, res) => {
  try {
    const adminId = parseInt(req.params.id, 10);
    const superAdminId = req.user.id;

    const { type } = req.query;

    let whereClause = { adminId, superAdminId, status: 'PENDING' };
    if (type === 'VIEW_PASSWORD') {
      whereClause.actionType = 'VIEW_PASSWORD';
    } else {
      whereClause.actionType = { not: 'VIEW_PASSWORD' };
    }

    const request = await prisma.adminApprovalRequest.findFirst({
      where: whereClause
    });

    if (!request) {
      return res.status(404).json({ message: 'No pending request found' });
    }

    // Cancel the request by deleting it or marking it as REJECTED/CANCELLED.
    // For simplicity, we can just delete it, which also deletes the notification if cascading or we can just delete it.
    await prisma.adminApprovalRequest.delete({
      where: { id: request.id }
    });

    if (request.notificationId) {
      await prisma.notification.delete({
        where: { id: request.notificationId }
      }).catch(() => {}); // Ignore if it was already deleted
    }

    res.status(200).json({ message: 'Pending request has been canceled.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Request permission to view an Admin's password
// @route   POST /api/superadmin/users/:id/request-password-view
// @access  Private (Super Admin)
const requestPasswordView = async (req, res) => {
  try {
    const adminId = parseInt(req.params.id, 10);
    const superAdminId = req.user.id;

    const user = await prisma.user.findUnique({ where: { id: adminId } });
    if (!user || user.role !== 'ADMIN') {
      return res.status(404).json({ message: 'Admin not found' });
    }

    const pending = await prisma.adminApprovalRequest.findFirst({
      where: { adminId, superAdminId, status: 'PENDING', actionType: 'VIEW_PASSWORD', expiresAt: { gt: new Date() } }
    });
    if (pending) return res.status(400).json({ message: 'You already have a pending password view request.' });

    const notif = await prisma.notification.create({
      data: {
        userId: adminId,
        title: 'Approval Required: View Password',
        message: 'The Super Admin has requested permission to view your password. Please enter your password to confirm.',
        type: 'APPROVAL_REQUEST',
        metaData: { actionType: 'VIEW_PASSWORD', superAdminId }
      }
    });

    await prisma.adminApprovalRequest.create({
      data: {
        superAdminId,
        adminId,
        actionType: 'VIEW_PASSWORD',
        actionData: {},
        expiresAt: new Date(Date.now() + 30 * 60000), // 30 minutes
        notificationId: notif.id
      }
    });

    res.status(202).json({ message: 'Password view request sent.', pendingApproval: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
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
};
