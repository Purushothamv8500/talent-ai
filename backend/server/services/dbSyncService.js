import { prisma } from '../db.js';

/**
 * central candidate synchronization service for categorizing database tables
 */

function logDebug(...args) {
  if (process.env.DEBUG === 'true') {
    console.log(...args);
  }
}

export async function syncRegistration(candidateId) {
  try {
    const candidate = await prisma.user.findUnique({ where: { id: candidateId } });
    if (!candidate || candidate.role !== 'candidate') return;

    await prisma.registeredCandidate.upsert({
      where: { candidateId },
      update: {
        name: candidate.name,
        email: candidate.email
      },
      create: {
        candidateId,
        name: candidate.name,
        email: candidate.email
      }
    });
    logDebug(`[SYNC] Registered candidate ${candidate.email} synced.`);
  } catch (error) {
    console.error(`[SYNC] Error syncing registration for ${candidateId}:`, error.message);
  }
}

export async function syncAssignment(candidateId, type, assessmentId = null, status = 'pending', score = null) {
  try {
    const candidate = await prisma.user.findUnique({ where: { id: candidateId } });
    if (!candidate || candidate.role !== 'candidate') return;

    const data = {
      name: candidate.name,
      email: candidate.email,
      assessmentId: assessmentId ? String(assessmentId) : null,
      status,
      score: score !== null ? Number(score) : null
    };

    if (type === 'technical') {
      await prisma.technicalAssessmentCandidate.upsert({
        where: { candidateId },
        update: data,
        create: { candidateId, ...data }
      });
      logDebug(`[SYNC] Technical assessment candidate ${candidate.email} synced.`);
    } else if (type === 'coding') {
      await prisma.codingRoundCandidate.upsert({
        where: { candidateId },
        update: data,
        create: { candidateId, ...data }
      });
      logDebug(`[SYNC] Coding round candidate ${candidate.email} synced.`);
    } else if (type === 'communication') {
      const commData = {
        name: candidate.name,
        email: candidate.email,
        status,
        score: score !== null ? Number(score) : null
      };
      await prisma.communicationRoundCandidate.upsert({
        where: { candidateId },
        update: commData,
        create: { candidateId, ...commData }
      });
      logDebug(`[SYNC] Communication round candidate ${candidate.email} synced.`);
    }
  } catch (error) {
    console.error(`[SYNC] Error syncing assignment for ${candidateId}:`, error.message);
  }
}

export async function syncEvaluation(candidateId, overallScore, status = 'completed') {
  try {
    const candidate = await prisma.user.findUnique({ where: { id: candidateId } });
    if (!candidate || candidate.role !== 'candidate') return;

    const data = {
      name: candidate.name,
      email: candidate.email,
      score: Number(overallScore),
      status
    };

    if (overallScore >= 60) {
      // Upsert into ShortlistedCandidate
      await prisma.shortlistedCandidate.upsert({
        where: { candidateId },
        update: data,
        create: { candidateId, ...data }
      });
      // Delete from NotShortlistedCandidate
      try {
        await prisma.notShortlistedCandidate.delete({ where: { candidateId } });
      } catch (e) {
        // Doesn't exist, ignore
      }
      logDebug(`[SYNC] Candidate ${candidate.email} synced to Shortlisted (score: ${overallScore}%).`);
    } else {
      // Upsert into NotShortlistedCandidate
      await prisma.notShortlistedCandidate.upsert({
        where: { candidateId },
        update: data,
        create: { candidateId, ...data }
      });
      // Delete from ShortlistedCandidate
      try {
        await prisma.shortlistedCandidate.delete({ where: { candidateId } });
      } catch (e) {
        // Doesn't exist, ignore
      }
      logDebug(`[SYNC] Candidate ${candidate.email} synced to Not Shortlisted (score: ${overallScore}%).`);
    }
  } catch (error) {
    console.error(`[SYNC] Error syncing evaluation for ${candidateId}:`, error.message);
  }
}

export async function syncAllExisting() {
  try {
    logDebug('[SYNC] Starting initial database backfill sync...');
    const candidates = await prisma.user.findMany({ where: { role: 'candidate' } });
    
    for (const cand of candidates) {
      // 1. Sync Registration
      await syncRegistration(cand.id);

      // 2. Sync Technical Assignment
      if (cand.assignedAssessmentId) {
        const techRes = await prisma.technicalResult.findFirst({
          where: { candidateId: cand.id, assessmentId: cand.assignedAssessmentId }
        });
        const status = techRes?.status || cand.assessmentStatus || 'pending';
        const score = techRes?.mcqScore || null;
        await syncAssignment(cand.id, 'technical', cand.assignedAssessmentId, status, score);
      }

      // 3. Sync Coding Round
      const codingResults = await prisma.codingResult.findMany({ where: { candidateId: cand.id } });
      if (codingResults.length > 0) {
        let totalCodingScore = 0;
        codingResults.forEach(r => { totalCodingScore += (r.correctnessScore || 0); });
        const avgCodingScore = Math.round(totalCodingScore / codingResults.length);
        const assessmentId = codingResults[0].assessmentId;
        await syncAssignment(cand.id, 'coding', assessmentId, 'completed', avgCodingScore);
      }

      // 4. Sync Communication Round
      const commRes = await prisma.communicationResult.findFirst({ where: { candidateId: cand.id } });
      const inCommStage = cand.assessmentType === 'communication' || cand.pipelineStage?.toLowerCase().includes('communication');
      if (commRes || inCommStage) {
        const status = commRes ? 'completed' : 'pending';
        const score = commRes?.communicationScore || null;
        await syncAssignment(cand.id, 'communication', null, status, score);
      }

      // 5. Sync Evaluation (Shortlisted vs Not Shortlisted)
      const report = await prisma.interviewReport.findFirst({ where: { candidateId: cand.id } });
      if (report) {
        await syncEvaluation(cand.id, report.overallScore, report.aiRecommendation === 'Hire' ? 'passed' : 'failed');
      } else {
        // Look up by best score or directory candidates score if available
        const dirCand = await prisma.directoryCandidate.findFirst({
          where: { email: { equals: cand.email, mode: 'insensitive' } }
        });
        
        let bestScore = null;
        if (dirCand?.source && typeof dirCand.source === 'object') {
          bestScore = dirCand.source.aiScore || dirCand.source.matchScore || null;
        }

        if (bestScore !== null) {
          await syncEvaluation(cand.id, bestScore, 'pending');
        }
      }
    }
    logDebug(`[SYNC] Database backfill sync complete. Mapped ${candidates.length} candidate record(s).`);
  } catch (error) {
    console.error('[SYNC] Error running initial database sync:', error);
  }
}
