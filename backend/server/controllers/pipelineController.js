import { getDb } from '../db.js';
import { sendEmail } from '../services/emailService.js';

export async function updateCandidateStage(req, res) {
  const { candidateId } = req.params;
  const { stage } = req.body;
  const companyId = req.user?.companyId;

  try {
    const db = await getDb();

    // Tenant isolation check
    if (companyId) {
      const companyJobs = await db.job.findMany({
        where: { companyId },
        select: { id: true }
      });
      const jobIds = companyJobs.map(j => j.id);

      const jobApp = await db.jobApplication.findFirst({
        where: { candidateId, jobId: { in: jobIds } }
      });
      const app = await db.application.findFirst({
        where: { candidateId, jobId: { in: jobIds } }
      });

      if (!jobApp && !app) {
        return res.status(403).json({ message: "You don't have permission to update this candidate's stage." });
      }
    } else if (req.user?.id) {
      // Fallback: Check if job recruiter is the user
      const recruiterJobs = await db.job.findMany({
        where: { recruiterId: req.user.id },
        select: { id: true }
      });
      const jobIds = recruiterJobs.map(j => j.id);

      const jobApp = await db.jobApplication.findFirst({
        where: { candidateId, jobId: { in: jobIds } }
      });
      const app = await db.application.findFirst({
        where: { candidateId, jobId: { in: jobIds } }
      });

      if (!jobApp && !app) {
        return res.status(403).json({ message: "You don't have permission to update this candidate's stage." });
      }
    }

    // Enforce shortlisting threshold: candidates may only be moved to SHORTLISTED
    // if they have a job application / resume match score >= SHORTLIST_THRESHOLD
    if (typeof stage === 'string' && stage.toUpperCase().includes('SHORTLIST')) {
      try {
        const best = await db.jobApplication.findFirst({
          where: { candidateId },
          orderBy: { matchScore: 'desc' }
        });
        const matchScore = best?.matchScore ?? null;
        if (matchScore === null || isNaN(matchScore) || matchScore < 75) {
          console.warn(`[PIPELINE] Shortlist blocked for candidate ${candidateId} — insufficient match score: ${matchScore}`);
          return res.status(400).json({ message: 'Candidate does not meet the shortlisting threshold (>= 75%). Shortlisting blocked.', matchScore });
        }
      } catch (err) {
        console.error('[PIPELINE] Error validating shortlist threshold:', err.message);
        return res.status(500).json({ message: 'Error validating shortlisting eligibility.' });
      }
    }

    await db.user.update({
      where: { id: candidateId },
      data: { pipelineStage: stage }
    });
    
    // Fetch candidate to get their email
    const user = await db.user.findUnique({ where: { id: candidateId } });

    if (user && user.email) {
      let subject, body;

      if (stage === 'Technical Assessment Assigned') {
        subject = 'TalentAI: Action Required - Technical Assessment';
        body = `Dear ${user.name},\n\nYou have been moved to the Technical Assessment stage. Please log in to your portal to complete it.`;
      } else if (stage === 'Communication Round Invited') {
        subject = 'TalentAI: Action Required - Communication Round';
        body = `Dear ${user.name},\n\nYou have cleared the technical round! Please log in to complete your AI Communication Round.`;
      } else if (stage === 'Offer Released') {
        subject = 'TalentAI: Congratulations! Job Offer inside';
        body = `Dear ${user.name},\n\nWe are thrilled to extend an offer. Please log in to view the details.`;
      } else if (stage === 'Rejected' || stage === 'No Hire') {
        subject = 'TalentAI: Update on your application';
        body = `Dear ${user.name},\n\nThank you for your time. Unfortunately, we will not be moving forward with your application.`;
      } else {
        subject = `TalentAI: Application Update`;
        body = `Dear ${user.name},\n\nYour application status has been updated to: ${stage}.`;
      }

      try {
        const emailResult = await sendEmail(user.id || 0, user.email, subject, body, 'pipeline_notification', companyId);
        if (!emailResult || emailResult.success === false) {
          console.warn(`[PIPELINE] Notification email for ${candidateId} failed:`, emailResult && emailResult.error);
        }
      } catch (e) {
        console.error('[PIPELINE] Error sending pipeline notification email:', e.message);
      }
    }

    res.json({ message: 'Pipeline stage updated successfully' });
  } catch (error) {
    console.error('Error updating pipeline stage:', error);
    res.status(500).json({ message: 'Error updating pipeline stage' });
  }
}

export async function getCandidatePipeline(req, res) {
  const candidateId = req.params.candidateId || req.user.id;

  try {
    const db = await getDb();
    const user = await db.user.findUnique({ where: { id: candidateId } });

    if (!user) {
        return res.status(404).json({ message: 'Candidate not found' });
    }

    res.json({ stage: user.pipelineStage || 'Applied' });
  } catch (error) {
    console.error('Error fetching candidate pipeline:', error);
    res.status(500).json({ message: 'Error fetching candidate pipeline' });
  }
}

export async function getPipelineOverview(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;
    
    const jobWhere = companyId ? { companyId } : { recruiterId: req.user.id };
    const jobs = await db.job.findMany({ where: jobWhere, select: { id: true } });
    const jobIds = jobs.map(j => j.id);

    const jobApps = await db.jobApplication.findMany({
      where: { jobId: { in: jobIds }, candidateId: { not: null } },
      select: { candidateId: true }
    });
    const apps = await db.application.findMany({
      where: { jobId: { in: jobIds } },
      select: { candidateId: true }
    });

    const candidateIds = Array.from(new Set([
      ...jobApps.map(a => a.candidateId),
      ...apps.map(a => a.candidateId)
    ].filter(Boolean)));

    const candidates = await db.user.findMany({
      where: { id: { in: candidateIds }, role: 'candidate' }
    });
    
    // Group by stage
    const overview = candidates.reduce((acc, c) => {
        const stage = c.pipelineStage || 'Applied';
        acc[stage] = (acc[stage] || 0) + 1;
        return acc;
    }, {});

    res.json(overview);
  } catch (error) {
    console.error('Error fetching pipeline overview:', error);
    res.status(500).json({ message: 'Error fetching pipeline overview' });
  }
}
