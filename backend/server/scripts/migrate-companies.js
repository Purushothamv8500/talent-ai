/**
 * Data Migration Script: Populate Company Records from Existing Data
 * 
 * This script:
 * 1. Reads unique company text values from the users and jobs tables
 * 2. Creates Company records with auto-generated slugs
 * 3. Backfills companyId on users, jobs, assessments, directory_candidates,
 *    interview_schedules, and email_logs
 * 
 * Usage: node server/scripts/migrate-companies.js
 * 
 * Safe to run multiple times — uses upsert logic.
 */

import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Load .env
try {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
      const parts = line.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
        if (key && !key.startsWith('#')) {
          process.env[key] = val;
        }
      }
    });
  }
} catch (e) {
  console.error('Failed to load .env:', e);
}

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const DATABASE_URL = process.env['DIRECT_URL'] || process.env['DATABASE_URL'];
if (!DATABASE_URL) {
  console.error('ERROR: Missing DATABASE_URL/DIRECT_URL environment variable.');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(DATABASE_URL),
});

/**
 * Generate a URL-friendly slug from a company name
 */
function generateSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')  // Remove special chars
    .replace(/\s+/g, '-')           // Spaces to hyphens
    .replace(/-+/g, '-')            // Collapse multiple hyphens
    .replace(/^-|-$/g, '');          // Trim leading/trailing hyphens
}

async function main() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║  TalentAI — Company Data Migration Script                ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');

  await prisma.$connect();
  console.log('[MIGRATE] Connected to PostgreSQL.\n');

  // ─── Step 1: Collect unique company names from users and jobs ──────────

  const usersWithCompany = await prisma.user.findMany({
    where: {
      company: { not: null },
      role: 'recruiter'
    },
    select: { id: true, company: true }
  });

  const jobsWithCompany = await prisma.job.findMany({
    select: { id: true, company: true, recruiterId: true }
  });

  // Build unique company name set
  const companyNames = new Set();
  for (const u of usersWithCompany) {
    if (u.company && u.company.trim()) {
      companyNames.add(u.company.trim());
    }
  }
  for (const j of jobsWithCompany) {
    if (j.company && j.company.trim()) {
      companyNames.add(j.company.trim());
    }
  }

  if (companyNames.size === 0) {
    // Create a default company if none exist
    companyNames.add('TalentAI Inc.');
    console.log('[MIGRATE] No existing company text found. Will create default "TalentAI Inc."');
  }

  console.log(`[MIGRATE] Found ${companyNames.size} unique company name(s):\n`);
  for (const name of companyNames) {
    console.log(`  • ${name}`);
  }
  console.log('');

  // ─── Step 2: Create Company records ────────────────────────────────────

  const companyMap = new Map(); // name -> Company record

  for (const name of companyNames) {
    const slug = generateSlug(name);
    
    // Upsert: create if slug doesn't exist, otherwise fetch existing
    let company = await prisma.company.findUnique({ where: { slug } });
    
    if (!company) {
      company = await prisma.company.create({
        data: {
          name,
          slug,
          status: 'active'
        }
      });
      console.log(`[MIGRATE] ✅ Created company: "${name}" (slug: ${slug}, id: ${company.id})`);
    } else {
      console.log(`[MIGRATE] ℹ️  Company already exists: "${name}" (slug: ${slug}, id: ${company.id})`);
    }

    companyMap.set(name, company);
  }
  console.log('');

  // ─── Step 3: Backfill companyId on Users ───────────────────────────────

  let userCount = 0;
  for (const u of usersWithCompany) {
    const companyName = u.company?.trim();
    if (!companyName) continue;
    
    const company = companyMap.get(companyName);
    if (!company) continue;

    await prisma.user.update({
      where: { id: u.id },
      data: {
        companyId: company.id,
        companyRole: 'owner' // First recruiter for each company becomes owner
      }
    });
    userCount++;
  }
  console.log(`[MIGRATE] ✅ Backfilled companyId on ${userCount} user(s).`);

  // ─── Step 4: Backfill companyId on Jobs ────────────────────────────────

  let jobCount = 0;
  for (const j of jobsWithCompany) {
    const companyName = j.company?.trim();
    if (!companyName) continue;

    const company = companyMap.get(companyName);
    if (!company) continue;

    await prisma.job.update({
      where: { id: j.id },
      data: { companyId: company.id }
    });
    jobCount++;
  }
  console.log(`[MIGRATE] ✅ Backfilled companyId on ${jobCount} job(s).`);

  // ─── Step 5: Backfill companyId on Assessments ─────────────────────────
  // Assessments are linked via createdBy (recruiter user ID)

  const assessments = await prisma.assessment.findMany({
    where: { companyId: null },
    select: { id: true, createdBy: true }
  });

  let assessmentCount = 0;
  for (const a of assessments) {
    if (!a.createdBy) continue;

    // Find the recruiter's company
    const recruiter = await prisma.user.findUnique({
      where: { id: a.createdBy },
      select: { companyId: true }
    });

    if (recruiter?.companyId) {
      await prisma.assessment.update({
        where: { id: a.id },
        data: { companyId: recruiter.companyId }
      });
      assessmentCount++;
    }
  }
  console.log(`[MIGRATE] ✅ Backfilled companyId on ${assessmentCount} assessment(s).`);

  // ─── Step 6: Backfill companyId on DirectoryCandidate ──────────────────
  // Directory candidates don't have a direct recruiter FK, so we assign them
  // to the first/default company

  const defaultCompany = companyMap.values().next().value;
  if (defaultCompany) {
    const dirResult = await prisma.directoryCandidate.updateMany({
      where: { companyId: null },
      data: { companyId: defaultCompany.id }
    });
    console.log(`[MIGRATE] ✅ Backfilled companyId on ${dirResult.count} directory candidate(s) (default company: ${defaultCompany.name}).`);
  }

  // ─── Step 7: Backfill companyId on InterviewSchedules ──────────────────
  // Interview schedules don't have a direct company FK currently.
  // We'll assign based on the job's company or the default company.

  const schedules = await prisma.interviewSchedule.findMany({
    where: { companyId: null },
    select: { id: true, jobId: true }
  });

  let scheduleCount = 0;
  for (const s of schedules) {
    let companyId = defaultCompany?.id;

    if (s.jobId) {
      const job = await prisma.job.findUnique({
        where: { id: s.jobId },
        select: { companyId: true }
      });
      if (job?.companyId) companyId = job.companyId;
    }

    if (companyId) {
      await prisma.interviewSchedule.update({
        where: { id: s.id },
        data: { companyId }
      });
      scheduleCount++;
    }
  }
  console.log(`[MIGRATE] ✅ Backfilled companyId on ${scheduleCount} interview schedule(s).`);

  if (defaultCompany) {
    const emailResult = await prisma.emailLog.updateMany({
      where: { companyId: null },
      data: { companyId: defaultCompany.id }
    });
    console.log(`[MIGRATE] ✅ Backfilled companyId on ${emailResult.count} email log(s).`);
  }

  // ─── Step 9: Backfill companyId on JobApplications ──────────────────────
  // Job applications are linked to a Job, which belongs to a Company.

  const jobApps = await prisma.jobApplication.findMany({
    where: { companyId: null },
    select: { id: true, jobId: true }
  });
  let jobAppCount = 0;
  for (const app of jobApps) {
    if (app.jobId) {
      const job = await prisma.job.findUnique({
        where: { id: app.jobId },
        select: { companyId: true }
      });
      if (job?.companyId) {
        await prisma.jobApplication.update({
          where: { id: app.id },
          data: { companyId: job.companyId }
        });
        jobAppCount++;
      }
    }
  }
  console.log(`[MIGRATE] ✅ Backfilled companyId on ${jobAppCount} job application(s).`);

  // ─── Step 10: Backfill companyId on Applications ────────────────────────
  // Applications are linked to a Job, which belongs to a Company.

  const apps = await prisma.application.findMany({
    where: { companyId: null },
    select: { id: true, jobId: true }
  });
  let appCount = 0;
  for (const app of apps) {
    if (app.jobId) {
      const job = await prisma.job.findUnique({
        where: { id: app.jobId },
        select: { companyId: true }
      });
      if (job?.companyId) {
        await prisma.application.update({
          where: { id: app.id },
          data: { companyId: job.companyId }
        });
        appCount++;
      }
    }
  }
  console.log(`[MIGRATE] ✅ Backfilled companyId on ${appCount} application(s).`);

  // ─── Summary ──────────────────────────────────────────────────────────

  console.log('\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║  Migration Complete!                                     ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log(`\n  Companies created/found:  ${companyMap.size}`);
  console.log(`  Users backfilled:         ${userCount}`);
  console.log(`  Jobs backfilled:          ${jobCount}`);
  console.log(`  Assessments backfilled:   ${assessmentCount}`);
  console.log(`  Schedules backfilled:     ${scheduleCount}`);
  console.log(`  Job Apps backfilled:      ${jobAppCount}`);
  console.log(`  Applications backfilled:  ${appCount}`);
  console.log('');

  await prisma.$disconnect();
}

main().catch(err => {
  console.error('[MIGRATE] Fatal error:', err);
  process.exit(1);
});
