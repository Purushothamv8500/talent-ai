import { prisma } from '../server/db.js';

async function main() {
  const email = 'purushvinni@gmail.com';
  const user = await prisma.user.findUnique({ where: { email } });
  console.log(JSON.stringify(user, null, 2));
}

main().finally(() => prisma.$disconnect());
