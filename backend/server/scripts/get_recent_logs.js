import { prisma } from '../db.js';

async function main() {
  try {
    const logs = await prisma.emailLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        recipientEmail: true,
        subject: true,
        status: true,
        errorMessage: true,
        previewUrl: true,
        createdAt: true
      }
    });
    console.log('Recent 5 Email Logs summary:');
    console.log(JSON.stringify(logs, null, 2));
  } catch (error) {
    console.error('Error fetching email logs:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
