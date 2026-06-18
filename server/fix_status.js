const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.notification.deleteMany({});
  await prisma.disbursement.deleteMany({});
  await prisma.application.updateMany({
    where: { status: 'DISBURSED' },
    data: { status: 'APPROVED' }
  });
  await prisma.statusHistory.deleteMany({
    where: { toStatus: 'DISBURSED' }
  });
  await prisma.$executeRawUnsafe(`UPDATE "Scholarship" SET "fundingBalance" = 0`);
  console.log("All notifications, disbursements, and balances cleared!");
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
