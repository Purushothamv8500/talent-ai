import { prisma } from './server/db.js';

async function main() {
  const latestLog = await prisma.emailLog.findFirst({
    where: { subject: { contains: 'Application Received' } },
    orderBy: { createdAt: 'desc' }
  });
  if (latestLog) {
    console.log('====================================');
    console.log('SUBJECT:', latestLog.subject);
    console.log('RECIPIENT:', latestLog.recipientEmail);
    console.log('STATUS:', latestLog.status);
    console.log('====================================');
    console.log('BODY HTML:');
    console.log(latestLog.body);
    console.log('====================================');
  } else {
    console.log('No application confirmation email logs found.');
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
