const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateExistingUsers() {
  try {
    const result = await prisma.user.updateMany({
      where: {
        isEmailVerified: false,
      },
      data: {
        isEmailVerified: true,
      },
    });
    console.log(`Successfully verified ${result.count} existing users.`);
  } catch (error) {
    console.error('Error verifying users:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateExistingUsers();
