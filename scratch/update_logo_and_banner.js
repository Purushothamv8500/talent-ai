import { prisma } from '../backend/server/db.js';

async function main() {
  await prisma.$connect();
  const company = await prisma.company.update({
    where: { slug: 'vaultsphereai' },
    data: {
      logo: '/uploads/vaultsphere-logo.png',
      banner: '/uploads/vaultsphere-banner.png'
    }
  });
  console.log('UPDATED COMPANY:', JSON.stringify(company, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
