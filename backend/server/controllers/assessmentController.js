import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '../db.js';
import { createNotification } from '../services/notificationService.js';
import { sendAssessmentInvite } from '../services/emailService.js';
import { syncRegistration, syncAssignment } from '../services/dbSyncService.js';

export async function createAssessment(req, res) {
  const { 
    title, 
    job_id, 
    duration_minutes, 
    mcq_count, 
    coding_difficulty, 
    coding_count, 
    tech_pass_pct, 
    coding_pass_pct, 
    overall_pass_pct, 
    mcq_questions, 
    coding_questions,
    candidate_name,
    candidate_email
  } = req.body;
  const created_by = req.user.id;
  const companyId = req.user.companyId || null;

  try {
    const db = await getDb();
    
    // Create the assessment using Prisma
    const assessment = await db.assessment.create({
      data: {
        title,
        jobId: job_id || null,
        createdBy: created_by,
        companyId,
        durationMinutes: duration_minutes ? Number(duration_minutes) : null,
        mcqCount: mcq_count ? Number(mcq_count) : null,
        codingDifficulty,
        codingCount: coding_count ? Number(coding_count) : null,
        techPassPct: tech_pass_pct ? Number(tech_pass_pct) : null,
        codingPassPct: coding_pass_pct ? Number(coding_pass_pct) : null,
        overallPassPct: overall_pass_pct ? Number(overall_pass_pct) : null,
        status: 'active',
        mcqQuestions: mcq_questions || [],
        codingQuestions: coding_questions || []
      }
    });

    const assessmentId = assessment.id;

    // Handle candidate assignment if email is provided
    if (candidate_email && candidate_email.trim()) {
      const email = candidate_email.trim().toLowerCase();
      let candidate = await db.user.findUnique({ where: { email } });

      if (!candidate) {
        // Create a new candidate user
        const tempPassword = crypto.randomBytes(6).toString('hex');
        const passwordHash = await bcrypt.hash(tempPassword, 12);
        candidate = await db.user.create({
          data: {
            name: candidate_name ? candidate_name.trim() : email.split('@')[0],
            email,
            passwordHash,
            role: 'candidate',
            emailVerified: true,
            status: 'active'
          }
        });
      }

      if (candidate) {
        // Delete old attempts & results in a transaction-like sequence
        await db.technicalResult.deleteMany({ where: { candidateId: candidate.id } });
        await db.codingResult.deleteMany({ where: { candidateId: candidate.id } });
        await db.communicationResult.deleteMany({ where: { candidateId: candidate.id } });
        await db.assessmentAttempt.deleteMany({ where: { candidateId: candidate.id } });
        await db.interviewReport.deleteMany({ where: { candidateId: candidate.id } });

        // Assign assessment and update pipeline stage
        await db.user.update({
          where: { id: candidate.id },
          data: {
            assignedAssessmentId: assessmentId,
            pipelineStage: 'Technical Assessment Assigned'
          }
        });

        await syncRegistration(candidate.id);
        await syncAssignment(candidate.id, 'technical', assessmentId, 'pending', null);

        // Create notification for candidate
        await createNotification(
          candidate.id, 
          'assessment_assigned', 
          'Technical Assessment Assigned', 
          `You have been assigned the assessment: ${title}`, 
          assessmentId
        );

        // Send assessment invitation email
        const assessmentLink = `${req.headers.origin || 'http://localhost:5176'}/candidate-login.html`;
        await sendAssessmentInvite(candidate, title, assessmentLink, null, companyId);
      }
    }

    res.status(201).json({ message: 'Assessment created successfully', id: assessmentId });
  } catch (error) {
    console.error('Error creating assessment:', error);
    res.status(500).json({ message: 'Error creating assessment', error: error.message });
  }
}

export async function getAssessments(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user.companyId;
    const where = companyId ? { companyId } : { createdBy: req.user.id };

    const assessments = await db.assessment.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    res.json(assessments);
  } catch (error) {
    console.error('Error fetching assessments:', error);
    res.status(500).json({ message: 'Error fetching assessments' });
  }
}

export async function getAssessmentById(req, res) {
  try {
    const db = await getDb();
    const assessment = await db.assessment.findUnique({
      where: { id: req.params.id }
    });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });
    
    // Tenant isolation check
    if (req.user?.role === 'recruiter') {
      if (req.user.companyId) {
        if (assessment.companyId !== req.user.companyId) {
          return res.status(403).json({ message: "You don't have permission to access this assessment." });
        }
      } else if (assessment.createdBy !== req.user.id) {
        return res.status(403).json({ message: "You don't have permission to access this assessment." });
      }
    }

    res.json(assessment);
  } catch (error) {
    console.error('Error fetching assessment:', error);
    res.status(500).json({ message: 'Error fetching assessment' });
  }
}

export async function updateAssessment(req, res) {
  const id = req.params.id;
  const { title, job_id, duration_minutes, mcq_count, coding_difficulty, coding_count, tech_pass_pct, coding_pass_pct, overall_pass_pct, status, mcq_questions, coding_questions } = req.body;
  
  try {
    const db = await getDb();
    const assessment = await db.assessment.findUnique({ where: { id } });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    // Tenant isolation check
    if (req.user.companyId) {
      if (assessment.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to update this assessment." });
      }
    } else if (assessment.createdBy !== req.user.id) {
      return res.status(403).json({ message: "You don't have permission to update this assessment." });
    }

    await db.assessment.update({
      where: { id },
      data: {
        title,
        jobId: job_id || null,
        durationMinutes: duration_minutes ? Number(duration_minutes) : null,
        mcqCount: mcq_count ? Number(mcq_count) : null,
        codingDifficulty,
        codingCount: coding_count ? Number(coding_count) : null,
        techPassPct: tech_pass_pct ? Number(tech_pass_pct) : null,
        codingPassPct: coding_pass_pct ? Number(coding_pass_pct) : null,
        overallPassPct: overall_pass_pct ? Number(overall_pass_pct) : null,
        status,
        mcqQuestions: mcq_questions || [],
        codingQuestions: coding_questions || []
      }
    });

    res.json({ message: 'Assessment updated successfully' });
  } catch (error) {
    console.error('Error updating assessment:', error);
    res.status(500).json({ message: 'Error updating assessment' });
  }
}

export async function deleteAssessment(req, res) {
  try {
    const db = await getDb();
    const assessment = await db.assessment.findUnique({ where: { id: req.params.id } });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    // Tenant isolation check
    if (req.user.companyId) {
      if (assessment.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to delete this assessment." });
      }
    } else if (assessment.createdBy !== req.user.id) {
      return res.status(403).json({ message: "You don't have permission to delete this assessment." });
    }

    await db.assessment.delete({ where: { id: req.params.id } });
    res.json({ message: 'Assessment deleted successfully' });
  } catch (error) {
    console.error('Error deleting assessment:', error);
    res.status(500).json({ message: 'Error deleting assessment' });
  }
}

export async function duplicateAssessment(req, res) {
  try {
    const db = await getDb();
    const assessment = await db.assessment.findUnique({ where: { id: req.params.id } });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    // Tenant isolation check
    if (req.user.companyId) {
      if (assessment.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to access this assessment." });
      }
    } else if (assessment.createdBy !== req.user.id) {
      return res.status(403).json({ message: "You don't have permission to access this assessment." });
    }

    const newAssessment = await db.assessment.create({
      data: {
        title: assessment.title + ' (Copy)',
        jobId: assessment.jobId,
        createdBy: req.user.id,
        companyId: req.user.companyId || null,
        durationMinutes: assessment.durationMinutes,
        mcqCount: assessment.mcqCount,
        codingDifficulty: assessment.codingDifficulty,
        codingCount: assessment.codingCount,
        techPassPct: assessment.techPassPct,
        codingPassPct: assessment.codingPassPct,
        overallPassPct: assessment.overallPassPct,
        status: 'active',
        mcqQuestions: assessment.mcqQuestions || [],
        codingQuestions: assessment.codingQuestions || []
      }
    });

    res.json({ message: 'Assessment duplicated successfully', id: newAssessment.id });
  } catch (error) {
    console.error('Error duplicating assessment:', error);
    res.status(500).json({ message: 'Error duplicating assessment' });
  }
}

export async function assignAssessment(req, res) {
  const { candidateId, candidateEmail, candidateName } = req.body;
  const assessmentId = req.params.id;
  const companyId = req.user.companyId || null;

  try {
    const db = await getDb();
    const assessment = await db.assessment.findUnique({ where: { id: assessmentId } });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    // Tenant isolation check
    if (req.user.companyId) {
      if (assessment.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to access this assessment." });
      }
    } else if (assessment.createdBy !== req.user.id) {
      return res.status(403).json({ message: "You don't have permission to access this assessment." });
    }

    // Fetch candidate details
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
          assessmentType: 'technical',
          invitationStatus: 'sent',
          assessmentStatus: 'pending',
          assessmentLinkExpiry: expiryDate
        }
      });
    } else if (candidate) {
      // Existing candidate — generate new password and update their record
      tempPassword = crypto.randomBytes(6).toString('base64url');
      const passwordHash = await bcrypt.hash(tempPassword, 12);
      const expiryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      candidate = await db.user.update({
        where: { id: candidate.id },
        data: {
          passwordHash,
          assessmentType: 'technical',
          invitationStatus: 'sent',
          assessmentStatus: 'pending',
          assessmentLinkExpiry: expiryDate
        }
      });
    }

    if (!candidate) return res.status(404).json({ message: 'Candidate not found' });

    const resolvedCandidateId = candidate.id;

    // Delete old attempts & results
    await db.technicalResult.deleteMany({ where: { candidateId: resolvedCandidateId } });
    await db.codingResult.deleteMany({ where: { candidateId: resolvedCandidateId } });
    await db.communicationResult.deleteMany({ where: { candidateId: resolvedCandidateId } });
    await db.assessmentAttempt.deleteMany({ where: { candidateId: resolvedCandidateId } });
    await db.interviewReport.deleteMany({ where: { candidateId: resolvedCandidateId } });

    // Update user pipeline stage and assign assessment
    await db.user.update({
      where: { id: resolvedCandidateId },
      data: {
        assignedAssessmentId: assessmentId,
        pipelineStage: 'Technical Assessment Assigned'
      }
    });

    await syncRegistration(resolvedCandidateId);
    await syncAssignment(resolvedCandidateId, 'technical', assessmentId, 'pending', null);
    
    // Create notification for candidate
    await createNotification(resolvedCandidateId, 'assessment_assigned', 'Technical Assessment Assigned', `You have been assigned the assessment: ${assessment.title}`, assessmentId);

    // Send assessment invitation email with credentials
    const assessmentLink = `${req.headers.origin || 'http://localhost:5176'}/candidate-login.html`;
    const emailResult = await sendAssessmentInvite(candidate, assessment.title, assessmentLink, tempPassword, companyId);
    if (!emailResult.success) {
      throw new Error(emailResult.error || 'Failed to send assessment invitation email.');
    }

    res.json({ message: 'Assessment assigned successfully', candidateId: resolvedCandidateId, emailResult });
  } catch (error) {
    console.error('Error assigning assessment:', error);
    res.status(500).json({ message: 'Error assigning assessment', error: error.message });
  }
}

export async function getSubmissions(req, res) {
  const assessmentId = req.params.id;
  try {
    const db = await getDb();
    
    // Get technical results for this assessment
    const assessmentTechResults = await db.technicalResult.findMany({
      where: { assessmentId }
    });
    
    // Get coding results for this assessment
    const assessmentCodingResults = await db.codingResult.findMany({
      where: { assessmentId }
    });

    res.json({
      technical: assessmentTechResults,
      coding: assessmentCodingResults
    });
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ message: 'Error fetching submissions' });
  }
}

export async function getCandidateAssessment(req, res) {
  try {
    const db = await getDb();
    const fullUser = await db.user.findUnique({
      where: { id: req.user.id }
    });
    
    if (!fullUser || !fullUser.assignedAssessmentId) {
        return res.status(404).json({ message: 'No assessment assigned' });
    }

    const assessment = await db.assessment.findUnique({
      where: { id: fullUser.assignedAssessmentId }
    });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });
    
    res.json(assessment);
  } catch (error) {
    console.error('Error fetching candidate assessment:', error);
    res.status(500).json({ message: 'Error fetching candidate assessment' });
  }
}

export async function submitTechnicalResult(req, res) {
  const { assessment_id, job_id, mcq_answers, mcq_score } = req.body;
  const candidate_id = req.user.id;

  try {
    const db = await getDb();
    const existing = await db.technicalResult.findFirst({
      where: { assessmentId: assessment_id, candidateId: candidate_id }
    });
    
    if (existing) {
        // Update
        await db.technicalResult.update({
          where: { id: existing.id },
          data: {
            mcqAnswers: mcq_answers,
            mcqScore,
            status: 'completed',
            completedAt: new Date()
          }
        });
    } else {
        // Insert
        await db.technicalResult.create({
          data: {
            assessmentId: assessment_id,
            candidateId: candidate_id,
            jobId: job_id || null,
            mcqAnswers: mcq_answers,
            mcqScore,
            startedAt: new Date(),
            completedAt: new Date(),
            status: 'completed'
          }
        });
    }

    // Determine overall completion
    // We'll update the pipeline stage to "Technical Assessment Completed"
    await db.user.update({
      where: { id: candidate_id },
      data: { pipelineStage: 'Technical Assessment Completed' }
    });

    await syncAssignment(candidate_id, 'technical', assessment_id, 'completed', mcq_score);
    
    // Notify recruiters
    const assessment = await db.assessment.findUnique({
      where: { id: assessment_id }
    });
    
    // For simplicity, just notify the creator
    if(assessment && assessment.createdBy) {
        await createNotification(assessment.createdBy, 'assessment_completed', 'Assessment Completed', `Candidate ${req.user.name} completed the technical assessment.`, assessment_id);
    }

    res.json({ message: 'Technical result submitted successfully' });
  } catch (error) {
    console.error('Error submitting technical result:', error);
    res.status(500).json({ message: 'Error submitting technical result' });
  }
}

export async function submitCodingResult(req, res) {
  const { assessment_id, question_index, language, code, test_cases_passed, total_test_cases, correctness_score, execution_time, memory_usage, code_quality_score } = req.body;
  const candidate_id = req.user.id;

  try {
    const db = await getDb();
    await db.codingResult.create({
      data: {
        assessmentId: assessment_id,
        candidateId: candidate_id,
        questionIndex: question_index ? Number(question_index) : null,
        language,
        code,
        testCasesPassed: test_cases_passed ? Number(test_cases_passed) : null,
        totalTestCases: total_test_cases ? Number(total_test_cases) : null,
        correctnessScore: correctness_score ? Number(correctness_score) : null,
        executionTime: String(execution_time || ''),
        memoryUsage: String(memory_usage || ''),
        codeQualityScore: code_quality_score ? Number(code_quality_score) : null,
        submittedAt: new Date()
      }
    });

    // Sync candidate coding round table
    const codingResults = await db.codingResult.findMany({ where: { candidateId: candidate_id } });
    if (codingResults.length > 0) {
      let totalCodingScore = 0;
      codingResults.forEach(r => { totalCodingScore += (r.correctnessScore || 0); });
      const avgCodingScore = Math.round(totalCodingScore / codingResults.length);
      await syncAssignment(candidate_id, 'coding', assessment_id, 'completed', avgCodingScore);
    }

    res.json({ message: 'Coding result submitted successfully' });
  } catch (error) {
    console.error('Error submitting coding result:', error);
    res.status(500).json({ message: 'Error submitting coding result' });
  }
}
