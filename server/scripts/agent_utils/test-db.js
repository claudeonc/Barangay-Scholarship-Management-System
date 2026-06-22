const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const profiles = await prisma.applicantProfile.findMany();
  console.log("PROFILES:");
  console.dir(profiles, { depth: null });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
