import { prisma } from '../backend/server/db.js';

async function main() {
  await prisma.$connect();
  const company = await prisma.company.findUnique({
    where: { slug: 'vaultsphereai' }
  });
  console.log('COMPANY DETAIL:', JSON.stringify(company, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
