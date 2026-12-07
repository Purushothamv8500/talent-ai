import { prisma } from '../db.js';

async function main() {
  try {
    const logs = await prisma.emailLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10
    });
    console.log('Latest 10 Email Logs:');
    console.log(JSON.stringify(logs, null, 2));
  } catch (error) {
    console.error('Error fetching email logs:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
