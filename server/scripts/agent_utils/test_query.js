const prisma = require('./src/config/db');

async function test() {
  try {
    const users = await prisma.user.findMany({
      where: { deletedAt: null },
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
          where: { status: 'PENDING', expiresAt: { gt: new Date() } },
          select: { id: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    console.log('Success:', users.length);
  } catch (err) {
    console.error('Error occurred:');
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

test();
