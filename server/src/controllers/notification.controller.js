const prisma = require('../config/db');
const bcrypt = require('bcryptjs');

// @desc    Get user's notifications
// @route   GET /api/notifications/me
// @access  Private
const getNotifications = async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { approvalRequest: true }
    });

    res.status(200).json(notifications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Mark notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const notification = await prisma.notification.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!notification) return res.status(404).json({ message: 'Not found' });

    await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });

    res.status(200).json({ message: 'Marked as read' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Approve a pending action
// @route   POST /api/notifications/:id/approve
// @access  Private
const approveAction = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { password } = req.body;

    if (!password) return res.status(400).json({ message: 'Password is required' });

    const notification = await prisma.notification.findUnique({
      where: { id, userId: req.user.id },
      include: { approvalRequest: true }
    });

    if (!notification || !notification.approvalRequest) {
      return res.status(404).json({ message: 'Approval request not found' });
    }

    const request = notification.approvalRequest;

    if (request.status !== 'PENDING') {
      return res.status(400).json({ message: `Request is already ${request.status}` });
    }

    if (new Date() > new Date(request.expiresAt)) {
      await prisma.adminApprovalRequest.update({ where: { id: request.id }, data: { status: 'EXPIRED' } });
      return res.status(400).json({ message: 'Approval request has expired' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid password' });
    }

    // Execute the action
    if (request.actionType === 'UPDATE') {
      const updateData = {};
      const { email, role, password: newPassword } = request.actionData;
      if (email) updateData.email = email;
      if (role) updateData.role = role;
      if (newPassword) {
        const salt = await bcrypt.genSalt(10);
        updateData.password = await bcrypt.hash(newPassword, salt);
        updateData.plainPassword = newPassword;
      }
      await prisma.user.update({ where: { id: user.id }, data: updateData });
      
      await prisma.systemActivity.create({
        data: {
          userId: request.superAdminId,
          targetUserId: user.id,
          action: 'ACCOUNT_UPDATED',
          details: 'Account updated by Super Admin (Approved by Admin)'
        }
      });
    } else if (request.actionType === 'TOGGLE_ACTIVE') {
      await prisma.user.update({
        where: { id: user.id },
        data: { isActive: !user.isActive }
      });
      await prisma.systemActivity.create({
        data: {
          userId: request.superAdminId,
          targetUserId: user.id,
          action: user.isActive ? 'ACCOUNT_DEACTIVATED' : 'ACCOUNT_ACTIVATED',
          details: `Account was ${user.isActive ? 'deactivated' : 'activated'} by Super Admin (Approved by Admin)`
        }
      });
    } else if (request.actionType === 'SOFT_DELETE') {
      await prisma.user.update({
        where: { id: user.id },
        data: { deletedAt: new Date() }
      });
      await prisma.systemActivity.create({
        data: {
          userId: request.superAdminId,
          targetUserId: user.id,
          action: 'ACCOUNT_SOFT_DELETED',
          details: `Moved account to Recycle Bin by Super Admin (Approved by Admin)`
        }
      });
    } else if (request.actionType === 'PERMANENT_DELETE') {
      // Delete related data
      await prisma.notification.deleteMany({ where: { userId: user.id } });
      await prisma.applicantProfile.deleteMany({ where: { userId: user.id } });
      await prisma.review.deleteMany({ where: { reviewerId: user.id } });
      await prisma.document.deleteMany({ where: { application: { applicantId: user.id } } });
      await prisma.review.deleteMany({ where: { application: { applicantId: user.id } } });
      await prisma.statusHistory.deleteMany({ where: { application: { applicantId: user.id } } });
      await prisma.gradeSubmission.deleteMany({ where: { application: { applicantId: user.id } } });
      await prisma.disbursement.deleteMany({ where: { application: { applicantId: user.id } } });
      await prisma.application.deleteMany({ where: { applicantId: user.id } });
      
      try {
        await prisma.user.delete({ where: { id: user.id } });
      } catch (e) {
        if (e.code !== 'P2025') throw e;
      }
      
      await prisma.systemActivity.create({
        data: {
          userId: request.superAdminId,
          targetUserId: null,
          action: 'ACCOUNT_PERMANENTLY_DELETED',
          details: `Permanently deleted account by Super Admin (Approved by Admin)`
        }
      });
    }

    // Update request status
    await prisma.adminApprovalRequest.update({ where: { id: request.id }, data: { status: 'APPROVED' } });
    await prisma.notification.update({ where: { id }, data: { isRead: true } });

    // Notify Super Admin
    let messageText = `Admin ${user.email} has approved your ${request.actionType} request.`;
    if (request.actionType === 'VIEW_PASSWORD') {
      messageText = `Admin ${user.email} has approved your password view request. Their password is: ${user.plainPassword}`;
    }

    await prisma.notification.create({
      data: {
        userId: request.superAdminId,
        title: 'Action Approved',
        message: messageText
      }
    });

    res.status(200).json({ message: 'Action approved and executed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Reject a pending action
// @route   POST /api/notifications/:id/reject
// @access  Private
const rejectAction = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const notification = await prisma.notification.findUnique({
      where: { id, userId: req.user.id },
      include: { approvalRequest: true }
    });

    if (!notification || !notification.approvalRequest) {
      return res.status(404).json({ message: 'Approval request not found' });
    }

    const request = notification.approvalRequest;

    if (request.status !== 'PENDING') {
      return res.status(400).json({ message: `Request is already ${request.status}` });
    }

    await prisma.adminApprovalRequest.delete({ where: { id: request.id } });
    await prisma.notification.update({ where: { id }, data: { isRead: true } });

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    // Notify Super Admin
    await prisma.notification.create({
      data: {
        userId: request.superAdminId,
        title: 'Action Rejected',
        message: `Admin ${user.email} has rejected your ${request.actionType} request.`
      }
    });

    res.status(200).json({ message: 'Action rejected' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = { getNotifications, markAsRead, approveAction, rejectAction };
