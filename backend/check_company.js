import { prisma } from './server/db.js';

async function main() {
  await prisma.$connect();
  const dirCands = await prisma.directoryCandidate.findMany({ where: { id: '101' } });
  console.log('CANDIDATE 101:', JSON.stringify(dirCands[0], null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
