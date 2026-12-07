#!/usr/bin/env node
import { prisma } from '../server/db.js';

async function fixShortlisted() {
  console.log('Scanning for incorrectly shortlisted candidates (threshold >= 75)...');
  try {
    // Find users with pipeline_stage containing 'shortlist' (case-insensitive)
    const candidates = await prisma.user.findMany({
      where: {
        pipelineStage: {
          not: null
        }
      }
    });

    for (const c of candidates) {
      const stage = (c.pipelineStage || '').toLowerCase();
      if (!stage.includes('shortlist')) continue;

      const best = await prisma.jobApplication.findFirst({
        where: { candidateId: c.id },
        orderBy: { matchScore: 'desc' }
      });
      const score = best ? (best.matchScore || best.match_score || 0) : 0;

      if (!score || score < 75) {
        console.log(`Candidate ${c.id} (${c.email}) incorrectly shortlisted — score=${score}. Updating pipeline_stage -> 'Applied'`);
        await prisma.user.update({ where: { id: c.id }, data: { pipelineStage: 'Applied' } });
      }
    }

    console.log('Shortlist validation completed.');
    process.exit(0);
  } catch (err) {
    console.error('Error in fix script:', err);
    process.exit(2);
  }
}

fixShortlisted();
