import { prisma } from './server/db.js';

async function main() {
  await prisma.$connect();
  const rawDirectory = await prisma.directoryCandidate.findMany({
    orderBy: { createdAt: 'desc' }
  });

  const seenEmails = new Set();
  const deduplicated = [];
  for (const item of rawDirectory) {
    const key = (item.email || '').toLowerCase().trim();
    if (key && seenEmails.has(key)) continue;
    if (key) seenEmails.add(key);
    deduplicated.push(item);
  }

  const emails = deduplicated.map(item => (item.email || '').toLowerCase().trim()).filter(Boolean);
  const emailToMaxScore = {};

  if (emails.length > 0) {
    const apps = await prisma.jobApplication.findMany({
      where: {
        email: {
          in: emails,
          mode: 'insensitive'
        }
      },
      select: {
        email: true,
        matchScore: true
      }
    });

    for (const app of apps) {
      const emailKey = (app.email || '').toLowerCase().trim();
      const score = app.matchScore ?? 0;
      if (emailToMaxScore[emailKey] === undefined || score > emailToMaxScore[emailKey]) {
        emailToMaxScore[emailKey] = score;
      }
    }
  }

  const enriched = deduplicated.map(item => {
    const email = (item.email || '').toLowerCase().trim();
    let score = 0;
    if (item.source && typeof item.source === 'object') {
      score = item.source.matchScore ?? item.source.aiScore ?? 0;
    } else if (item.source && typeof item.source === 'number') {
      score = item.source;
    }
    if (email && emailToMaxScore[email] !== undefined) {
      score = emailToMaxScore[email];
    }
    return { ...item, matchScore: score };
  });

  const shortlisted = enriched.filter(c => (c.matchScore ?? 0) >= 60);
  const notShortlisted = enriched.filter(c => (c.matchScore ?? 0) < 60);

  console.log('SHORTLISTED:', shortlisted.map(c => ({ id: c.id, name: c.name, email: c.email, score: c.matchScore })));
  console.log('NOT SHORTLISTED:', notShortlisted.map(c => ({ id: c.id, name: c.name, email: c.email, score: c.matchScore })));
}

main().catch(console.error).finally(() => prisma.$disconnect());
