import { prisma } from '../server/db.js';

async function main() {
  const email = 'purushvinni@gmail.com';
  const logs = await prisma.emailLog.findMany({
    where: { recipientEmail: email }
  });
  console.log(JSON.stringify(logs, null, 2));
}

main().finally(() => prisma.$disconnect());
