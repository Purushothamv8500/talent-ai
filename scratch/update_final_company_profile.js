import { prisma } from '../backend/server/db.js';

async function main() {
  await prisma.$connect();
  const company = await prisma.company.update({
    where: { slug: 'vaultsphereai' },
    data: {
      logo: '/uploads/vaultsphere-logo.png',
      banner: '/uploads/vaultsphere-banner.png',
      email: 'info@vaultsphere.ai',
      website: 'https://vaultsphere.ai',
      socialLinks: {
        linkedin: 'https://www.linkedin.com/company/vaultsphere-ai-technologies/posts/?feedView=all'
      }
    }
  });
  console.log('FINAL UPDATED COMPANY PROFILE:', JSON.stringify(company, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
