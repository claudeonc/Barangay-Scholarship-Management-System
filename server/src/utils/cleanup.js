const prisma = require('../config/db');

// This function checks the database for users who registered
// but never verified their email, and deletes them if they
// are older than 24 hours.
const cleanupUnverifiedUsers = async () => {
  try {
    // 24 hours ago
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    // Find all unverified users older than 24 hours
    // ONLY if they have no applications, reviews, or notifications
    const unverifiedUsers = await prisma.user.findMany({
      where: {
        isEmailVerified: false,
        createdAt: {
          lt: twentyFourHoursAgo
        },
        applications: { none: {} },
        reviews: { none: {} },
        notifications: { none: {} }
      },
      select: { id: true }
    });

    if (unverifiedUsers.length > 0) {
      const userIds = unverifiedUsers.map(u => u.id);
      
      // Delete associated profiles first (to avoid foreign key constraints)
      await prisma.applicantProfile.deleteMany({
        where: { userId: { in: userIds } }
      });
      
      // Delete the users
      await prisma.user.deleteMany({
        where: { id: { in: userIds } }
      });
      
      console.log(`[Cleanup] Successfully deleted ${userIds.length} unverified users older than 24 hours.`);
    }
  } catch (error) {
    console.error('[Cleanup] Error running cleanup job:', error);
  }
};

const purgeDeletedUsers = async () => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    // Find users who were soft-deleted more than 30 days ago
    const deletedUsers = await prisma.user.findMany({
      where: {
        deletedAt: {
          lte: thirtyDaysAgo
        }
      },
      select: { id: true }
    });

    if (deletedUsers.length > 0) {
      const userIds = deletedUsers.map(u => u.id);

      for (const id of userIds) {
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
          if (err.code !== 'P2025') console.error(`[Cleanup] Failed to delete user ${id}:`, err);
        }
      }

      console.log(`[Cleanup] Successfully purged ${userIds.length} users from the Recycle Bin.`);
    }
  } catch (error) {
    console.error('[Cleanup] Error running recycle bin purge job:', error);
  }
};

const cleanupExpiredRequests = async () => {
  try {
    const expiredRequests = await prisma.adminApprovalRequest.findMany({
      where: {
        status: 'PENDING',
        expiresAt: { lt: new Date() }
      },
      include: {
        admin: true
      }
    });

    if (expiredRequests.length > 0) {
      for (const req of expiredRequests) {
        await prisma.adminApprovalRequest.update({
          where: { id: req.id },
          data: { status: 'EXPIRED' }
        });

        const actionLabel = req.actionType === 'UPDATE' ? 'Edit Request' : 
                            req.actionType === 'SOFT_DELETE' ? 'Delete Request' : 
                            req.actionType === 'TOGGLE_ACTIVE' ? 'Status Toggle Request' : 
                            req.actionType === 'VIEW_PASSWORD' ? 'Password View Request' :
                            'Action Request';

        await prisma.notification.create({
          data: {
            userId: req.superAdminId,
            title: 'Request Expired',
            message: `Your pending ${actionLabel} for Admin ${req.admin.email} has expired without being acted upon.`,
            type: 'SYSTEM_ALERT'
          }
        });
      }
      console.log(`[Cleanup] Successfully expired ${expiredRequests.length} pending admin approval requests.`);
    }
  } catch (error) {
    console.error('[Cleanup] Error running expired requests cleanup job:', error);
  }
};

// Start the automated background job
const startCleanupJob = () => {
  // Run the cleanup immediately on startup
  cleanupUnverifiedUsers();
  purgeDeletedUsers();
  cleanupExpiredRequests();
  
  // Then run it every hour (1000ms * 60s * 60m)
  setInterval(() => {
    cleanupUnverifiedUsers();
    purgeDeletedUsers();
  }, 60 * 60 * 1000);
  
  // Run expired requests cleanup every 1 minute
  setInterval(() => {
    cleanupExpiredRequests();
  }, 60 * 1000);
  
  console.log('Automated cleanup jobs (unverified users & recycle bin) have started (runs every hour). Expired request cleanup runs every minute.');
};

module.exports = { startCleanupJob };
