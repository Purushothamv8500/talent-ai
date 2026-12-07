import { prisma } from '../backend/server/db.js';

async function main() {
  await prisma.$connect();
  
  // 1. Fetch all companies
  const companies = await prisma.company.findMany();
  console.log('--- COMPANIES ---');
  companies.forEach(c => {
    console.log(`ID: ${c.id} | Slug: ${c.slug} | Name: ${c.name}`);
  });

  // 2. Fetch all users who are recruiters
  const recruiters = await prisma.user.findMany({
    where: { role: 'recruiter' }
  });
  console.log('\n--- RECRUITERS ---');
  recruiters.forEach(r => {
    console.log(`ID: ${r.id} | Email: ${r.email} | Name: ${r.name} | CompanyId: ${r.companyId} | CompanyRole: ${r.companyRole}`);
  });

  // 3. Count of DirectoryCandidate per companyId
  const dirCounts = await prisma.directoryCandidate.groupBy({
    by: ['companyId'],
    _count: {
      id: true
    }
  });
  console.log('\n--- DIRECTORY CANDIDATE COUNTS BY COMPANY ---');
  dirCounts.forEach(d => {
    console.log(`CompanyId: ${d.companyId} | Count: ${d._count.id}`);
  });

  // 4. Print all directory candidates with their companyId and scores
  const allDir = await prisma.directoryCandidate.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      companyId: true,
      source: true
    }
  });
  console.log('\n--- ALL DIRECTORY CANDIDATES ---');
  allDir.forEach(c => {
    let score = 0;
    if (c.source && typeof c.source === 'object') {
      score = c.source.matchScore ?? c.source.aiScore ?? 0;
    } else if (c.source && typeof c.source === 'number') {
      score = c.source;
    }
    console.log(`ID: ${c.id} | Name: ${c.name} | Email: ${c.email} | CompanyId: ${c.companyId} | Score: ${score}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
