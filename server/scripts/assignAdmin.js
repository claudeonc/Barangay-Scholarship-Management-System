const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({
    where: { role: 'ADMIN', isActive: true },
  });

  if (!admin) {
    console.log('No active ADMIN found.');
    return;
  }

  console.log(`Found ADMIN: ${admin.email} (ID: ${admin.id})`);

  const updateResult = await prisma.scholarship.updateMany({
    where: { adminId: null },
    data: { adminId: admin.id },
  });

  console.log(`Updated ${updateResult.count} scholarships to belong to Admin ID ${admin.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
