import { prisma } from '../server/db.js';

async function main() {
  try {
    const company = await prisma.company.update({
      where: { slug: 'vaultsphereai' },
      data: {
        address: 'Bangalore, Ecospace Tech Park',
        phone: '+919676814589'
      }
    });
    console.log('✅ Company updated successfully in database:');
    console.log(`Name: ${company.name}`);
    console.log(`Address: ${company.address}`);
    console.log(`Phone: ${company.phone}`);
  } catch (error) {
    console.error('❌ Error updating company:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
