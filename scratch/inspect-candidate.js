import { prisma } from '../server/db.js';

async function main() {
  const email = 'purushvinni@gmail.com';
  console.log(`Checking database for email: ${email}`);

  // Query User table
  const user = await prisma.user.findUnique({
    where: { email }
  });
  console.log('\n--- User Record ---');
  console.log(user ? JSON.stringify(user, null, 2) : 'No User found with this email.');

  // Query JobApplication table
  const apps = await prisma.jobApplication.findMany({
    where: { email }
  });
  console.log('\n--- Job Applications ---');
  console.log(apps.length > 0 ? JSON.stringify(apps, null, 2) : 'No Job Applications found with this email.');

  // Query DirectoryCandidate table
  const directoryCandidates = await prisma.directoryCandidate.findMany({
    where: { email }
  });
  console.log('\n--- Directory Candidates ---');
  console.log(directoryCandidates.length > 0 ? JSON.stringify(directoryCandidates, null, 2) : 'No Directory Candidates found with this email.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
