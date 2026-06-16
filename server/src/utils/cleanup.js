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

// Start the automated background job
const startCleanupJob = () => {
  // Run the cleanup immediately on startup
  cleanupUnverifiedUsers();
  
  // Then run it every hour (1000ms * 60s * 60m)
  setInterval(cleanupUnverifiedUsers, 60 * 60 * 1000);
  console.log('Automated cleanup job for unverified users has started (runs every hour).');
};

module.exports = { startCleanupJob };
