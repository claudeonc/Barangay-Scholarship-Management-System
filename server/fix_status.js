const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const apps = await prisma.application.findMany({
    where: { status: 'APPROVED' },
    include: { reviews: true }
  });
  console.log("Approved applications:");
  console.log(JSON.stringify(apps, null, 2));

  // If we want to revert them to UNDER_REVIEW
  for (const app of apps) {
    if (app.reviews && app.reviews.length > 0) {
      await prisma.application.update({
        where: { id: app.id },
        data: { status: 'UNDER_REVIEW' }
      });
      console.log(`Reverted application ${app.id} to UNDER_REVIEW`);
    }
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
