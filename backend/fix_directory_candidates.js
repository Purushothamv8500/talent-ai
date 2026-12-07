import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { prisma } from './server/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const jsonPath = path.join(__dirname, 'server', 'data', 'directory_candidates.json');

async function main() {
  await prisma.$connect();
  console.log('Reading directory_candidates.json...');
  const data = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
  
  console.log(`Updating ${data.length} directory candidates...`);
  for (const row of data) {
    const id = String(row.id);
    await prisma.directoryCandidate.upsert({
      where: { id },
      update: {
        name: row.name ?? '',
        email: row.email ?? null,
        role: row.role ?? row.position ?? null,
        source: row
      },
      create: {
        id,
        name: row.name ?? '',
        email: row.email ?? null,
        role: row.role ?? row.position ?? null,
        source: row
      }
    });
    console.log(`Updated candidate: ${row.name} (ID: ${id})`);
  }
  console.log('All candidates updated successfully.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
