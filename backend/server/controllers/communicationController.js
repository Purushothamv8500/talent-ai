import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '../db.js';
import { sendCommunicationInvite } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';

export async function inviteCommunicationRound(req, res) {
  const { candidateId, jobId, jobTitle, candidateEmail, candidateName } = req.body;
  const assessmentLink = `${req.headers.origin || 'http://localhost:5176'}/candidate-login.html`;
  const companyId = req.user?.companyId || null;

  try {
    const db = await getDb();
    
    // Get candidate info
    let candidate = null;
    if (candidateId) {
      candidate = await db.user.findUnique({ where: { id: candidateId } });
    }

    if (!candidate && candidateEmail) {
      candidate = await db.user.findUnique({ where: { email: candidateEmail.trim().toLowerCase() } });
    }

    let tempPassword = null;

    if (!candidate && candidateEmail) {
      // Generate unique secure password
      tempPassword = crypto.randomBytes(6).toString('base64url');
      const passwordHash = await bcrypt.hash(tempPassword, 12);
      const expiryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      
      candidate = await db.user.create({
        data: {
          name: candidateName ? candidateName.trim() : candidateEmail.split('@')[0],
          email: candidateEmail.trim().toLowerCase(),
          passwordHash,
          role: 'candidate',
          emailVerified: true,
          status: 'active',
          assessmentType: 'communication',
          invitationStatus: 'sent',
          assessmentStatus: 'pending',
          assessmentLinkExpiry: expiryDate
        }
      });
    } else if (candidate) {
      // Existing candidate — generate new password and update record
      tempPassword = crypto.randomBytes(6).toString('base64url');
      const passwordHash = await bcrypt.hash(tempPassword, 12);
      const expiryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      
      candidate = await db.user.update({
        where: { id: candidate.id },
        data: {
          passwordHash,
          assessmentType: 'communication',
          invitationStatus: 'sent',
          assessmentStatus: 'pending',
          assessmentLinkExpiry: expiryDate
        }
      });
    }

    if (!candidate) return res.status(404).json({ message: 'Candidate not found' });

    const resolvedCandidateId = candidate.id;

    // Send email with credentials
    const emailResult = await sendCommunicationInvite(candidate, jobTitle, assessmentLink, tempPassword, companyId);

    // Update pipeline stage
    await db.user.update({
      where: { id: resolvedCandidateId },
      data: { pipelineStage: 'Communication Round Invited' }
    });

    // Create notification
    await createNotification(resolvedCandidateId, 'comm_round_invited', 'Communication Round Invitation', `You have been invited to the Communication Round for ${jobTitle}.`, jobId);

    res.json({ message: 'Invitation sent successfully', emailResult, candidateId: resolvedCandidateId });
  } catch (error) {
    console.error('Error inviting to communication round:', error);
    res.status(500).json({ message: 'Error sending invitation' });
  }
}

export async function submitCommunicationResult(req, res) {
  const { job_id, communication_score, confidence_score, fluency_score, grammar_score, professionalism_score, behavioral_score, ai_summary, questions, answers } = req.body;
  const candidate_id = req.user.id;

  try {
    const db = await getDb();
    
    let resolvedJobId = job_id;
    if (!resolvedJobId || resolvedJobId === '1' || resolvedJobId === 1) {
      const user = await db.user.findUnique({ where: { id: candidate_id } });
      if (user && user.assignedAssessmentId) {
        const assessment = await db.assessment.findUnique({ where: { id: user.assignedAssessmentId } });
        resolvedJobId = assessment ? assessment.jobId : null;
      } else {
        resolvedJobId = null;
      }
    }

    await db.communicationResult.create({
      data: {
        candidateId: candidate_id,
        jobId: resolvedJobId || null,
        communicationScore: communication_score ? Number(communication_score) : null,
        confidenceScore: confidence_score ? Number(confidence_score) : null,
        fluencyScore: fluency_score ? Number(fluency_score) : null,
        grammarScore: grammar_score ? Number(grammar_score) : null,
        professionalismScore: professionalism_score ? Number(professionalism_score) : null,
        behavioralScore: behavioral_score ? Number(behavioral_score) : null,
        aiSummary,
        questions: questions || [],
        answers: answers || []
      }
    });

    // Update pipeline stage
    await db.user.update({
      where: { id: candidate_id },
      data: { pipelineStage: 'Communication Round Completed' }
    });

    // Notify recruiter (hardcoded to id 1 for simplicity - let's find the job recruiter if possible)
    let recruiterId = '1';
    if (resolvedJobId) {
      const job = await db.job.findUnique({ where: { id: resolvedJobId } });
      if (job) recruiterId = job.recruiterId;
    }
    await createNotification(recruiterId, 'comm_round_completed', 'Communication Round Completed', `Candidate ${req.user.name} completed the Communication Round.`, candidate_id);

    res.json({ message: 'Communication result submitted successfully' });
  } catch (error) {
    console.error('Error submitting communication result:', error);
    res.status(500).json({ message: 'Error submitting communication result' });
  }
}

export async function getCommunicationResults(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;

    let results;
    if (companyId) {
      const companyJobs = await db.job.findMany({ where: { companyId }, select: { id: true } });
      const jobIds = companyJobs.map(j => j.id);
      results = await db.communicationResult.findMany({
        where: { jobId: { in: jobIds } },
        orderBy: { createdAt: 'desc' }
      });
    } else if (req.user?.id) {
      const recruiterJobs = await db.job.findMany({ where: { recruiterId: req.user.id }, select: { id: true } });
      const jobIds = recruiterJobs.map(j => j.id);
      results = await db.communicationResult.findMany({
        where: { jobId: { in: jobIds } },
        orderBy: { createdAt: 'desc' }
      });
    } else {
      results = await db.communicationResult.findMany({
        orderBy: { createdAt: 'desc' }
      });
    }

    res.json(results);
  } catch (error) {
    console.error('Error fetching communication results:', error);
    res.status(500).json({ message: 'Error fetching communication results' });
  }
}
