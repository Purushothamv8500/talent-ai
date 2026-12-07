import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '../db.js';
import { generateToken, generateRefreshToken } from '../middleware/auth.js';
import { syncEvaluation, syncAssignment } from '../services/dbSyncService.js';

// Watch trigger comment
/**
 * Candidate Login
 */
export async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPassword = password.trim();

  try {
    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE email = ?', [normalizedEmail]);

    // Permit recruiter users who are invited to an assessment to log in as a candidate
    const isInvitedCandidate = user && (user.assessment_status || user.assigned_assessment_id);
    if (!user || (user.role !== 'candidate' && !isInvitedCandidate)) {
      return res.status(401).json({ message: 'Invalid credentials. Only candidates can log in here.' });
    }

    if (!user.password_hash) {
      console.error(`[LOGIN] User ${normalizedEmail} has no password_hash set`);
      return res.status(401).json({ message: 'Invalid credentials - account not properly initialized.' });
    }

    if (user.assessment_link_expiry && new Date() > new Date(user.assessment_link_expiry)) {
      return res.status(403).json({ message: 'Assessment invitation link has expired.' });
    }

    if (user.assessment_status === 'completed') {
      return res.status(403).json({ message: 'Assessment has already been completed.' });
    }

    const isValidPassword = await bcrypt.compare(normalizedPassword, user.password_hash);
    console.log(`[LOGIN] Password comparison for ${normalizedEmail}: ${isValidPassword}`);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Reset failed attempts using Prisma (avoids PostgreSQL camelCase raw SQL issues)
    await db.user.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, status: 'active' } });

    const accessToken = generateToken({
      ...user,
      role: 'candidate' // Override role in token so candidate endpoints permit access
    });
    const refreshToken = generateRefreshToken(user);

    // Store refresh token in the refresh_tokens table
    const refreshExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await db.refreshToken.create({
      data: { userId: user.id, token: refreshToken, expiresAt: refreshExpiry, revoked: false }
    });

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60 * 1000 // 15 mins
    };

    res.cookie('accessToken', accessToken, cookieOptions);
    res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 });

    return res.json({
      message: 'Login successful!',
      token: accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: 'candidate', // Override role in response
        assessment_type: user.assessment_type || 'technical',
        assessment_status: user.assessment_status || 'pending',
        assigned_assessment_id: user.assigned_assessment_id || null
      }
    });
  } catch (error) {
    console.error('Error in candidate login:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Get current candidate profile
 */

export async function getProfile(req, res) {
  try {
    const db = await getDb();
    const allUsers = await db.all('SELECT * FROM users');
    const user = allUsers.find(u => u.id === req.user.id && u.role === 'candidate');

    if (!user) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    let warnings_count = 0;
    if (user.assigned_assessment_id) {
      const attempts = await db.all('SELECT * FROM assessment_attempts') || [];
      const attempt = attempts.find(a => a.assessment_id === user.assigned_assessment_id && a.candidate_id === user.id);
      if (attempt) {
        warnings_count = Number(attempt.warnings_count || 0);
      }
    }

    return res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      assessment_type: user.assessment_type || 'technical',
      assessment_status: user.assessment_status || 'pending',
      assigned_assessment_id: user.assigned_assessment_id || null,
      assessment_link_expiry: user.assessment_link_expiry || null,
      warnings_count
    });
  } catch (error) {
    console.error('Error fetching candidate profile:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Get assigned assessment (stripped of correct answers for security)
 */
export async function getAssessment(req, res) {
  try {
    const db = await getDb();
    const allUsers = await db.all('SELECT * FROM users');
    const user = allUsers.find(u => u.id === req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    if (user.assessment_type === 'communication') {
      const dbAttempt = await db.assessmentAttempt.findFirst({
        where: { assessmentId: 'communication', candidateId: user.id }
      });
      const attempt = dbAttempt ? {
        startedAt: dbAttempt.startedAt,
        warningsCount: dbAttempt.warningsCount,
        status: dbAttempt.status,
        mcqStartedAt: dbAttempt.mcqStartedAt,
        codingStartedAt: dbAttempt.codingStartedAt,
        communicationStartedAt: dbAttempt.communicationStartedAt,
        completedAt: dbAttempt.completedAt
      } : null;

      return res.json({
        id: 'communication',
        title: 'AI Communication Assessment',
        job_id: 1,
        duration_minutes: 15,
        mcq_count: 0,
        coding_count: 0,
        mcq_questions: [],
        coding_questions: [],
        attempt
      });
    }

    if (!user.assigned_assessment_id) {
      return res.status(404).json({ message: 'No assessment assigned to this candidate.' });
    }

    const assessment = await db.get('SELECT * FROM assessments WHERE id = ?', [user.assigned_assessment_id]);
    if (!assessment) {
      return res.status(404).json({ message: 'Assigned assessment not found.' });
    }

    const dbAttempt = await db.assessmentAttempt.findFirst({
      where: { assessmentId: assessment.id, candidateId: user.id }
    });
    const attempt = dbAttempt ? {
      startedAt: dbAttempt.startedAt,
      warningsCount: dbAttempt.warningsCount,
      status: dbAttempt.status,
      mcqStartedAt: dbAttempt.mcqStartedAt,
      codingStartedAt: dbAttempt.codingStartedAt,
      communicationStartedAt: dbAttempt.communicationStartedAt,
      completedAt: dbAttempt.completedAt
    } : null;

    // Parse questions JSON arrays
    let mcq_questions = [];
    let coding_questions = [];

    try {
      mcq_questions = typeof assessment.mcq_questions === 'string' 
        ? JSON.parse(assessment.mcq_questions || '[]') 
        : (assessment.mcq_questions || []);
    } catch (e) {
      console.error('Error parsing mcq_questions:', e);
    }

    try {
      coding_questions = typeof assessment.coding_questions === 'string' 
        ? JSON.parse(assessment.coding_questions || '[]') 
        : (assessment.coding_questions || []);
    } catch (e) {
      console.error('Error parsing coding_questions:', e);
    }

    // Sanitize MCQ questions: Remove correct answers
    const sanitizedMcq = mcq_questions.map((q, idx) => {
      const { correct_answer, ...rest } = q;
      return {
        id: q.id || idx + 1,
        ...rest
      };
    });

    // Sanitize Coding questions: Omit reference solution to prevent source viewing in DevTools
    const sanitizedCoding = coding_questions.map((q, idx) => {
      const { solution, ...rest } = q;
      return {
        id: q.id || idx + 1,
        ...rest
      };
    });

    return res.json({
      id: assessment.id,
      title: assessment.title,
      job_id: assessment.job_id,
      duration_minutes: assessment.duration_minutes || 90,
      mcq_count: assessment.mcq_count || sanitizedMcq.length,
      coding_count: assessment.coding_count || sanitizedCoding.length,
      mcq_questions: sanitizedMcq,
      coding_questions: sanitizedCoding,
      attempt
    });
  } catch (error) {
    console.error('Error fetching candidate assessment:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Save progress for MCQ assessment answers
 */
export async function saveAnswer(req, res) {
  const { assessment_id, answers } = req.body;
  const candidate_id = req.user.id;

  if (!assessment_id) {
    return res.status(400).json({ message: 'assessment_id is required.' });
  }

  try {
    const db = await getDb();

    // Use Prisma ORM directly — no raw SQL table scans
    const existing = await db.technicalResult.findFirst({
      where: { assessmentId: assessment_id, candidateId: candidate_id }
    });

    if (existing) {
      await db.technicalResult.update({
        where: { id: existing.id },
        data: { mcqAnswers: answers || {} }
      });
    } else {
      const assessment = await db.assessment.findUnique({ where: { id: assessment_id }, select: { jobId: true } });
      await db.technicalResult.create({
        data: {
          assessmentId: assessment_id,
          candidateId: candidate_id,
          jobId: assessment?.jobId || null,
          mcqAnswers: answers || {},
          mcqScore: 0,
          startedAt: new Date(),
          status: 'in_progress'
        }
      });
    }

    return res.json({ message: 'Answer progress saved.' });
  } catch (error) {
    console.error('Error saving MCQ answer:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Save/submit coding problem solution
 */
export async function saveCode(req, res) {
  const { assessment_id, question_index, language, code, test_cases_passed, total_test_cases, correctness_score, execution_time, memory_usage } = req.body;
  const candidate_id = req.user.id;

  if (!assessment_id || question_index === undefined) {
    return res.status(400).json({ message: 'assessment_id and question_index are required.' });
  }

  try {
    const db = await getDb();

    const existing = await db.codingResult.findFirst({
      where: {
        assessmentId: assessment_id,
        candidateId: candidate_id,
        questionIndex: Number(question_index)
      }
    });

    const data = {
      language: language || null,
      code: code || null,
      testCasesPassed: Number(test_cases_passed || 0),
      totalTestCases: Number(total_test_cases || 0),
      correctnessScore: Number(correctness_score || 0),
      executionTime: execution_time || '0ms',
      memoryUsage: memory_usage || '0MB',
      submittedAt: new Date()
    };

    if (existing) {
      await db.codingResult.update({ where: { id: existing.id }, data });
    } else {
      await db.codingResult.create({
        data: {
          assessmentId: assessment_id,
          candidateId: candidate_id,
          questionIndex: Number(question_index),
          ...data
        }
      });
    }

    return res.json({ message: 'Coding progress saved.' });
  } catch (error) {
    console.error('Error saving coding progress:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Save/submit communication audio recording answers
 */
export async function saveRecording(req, res) {
  const { job_id, communication_score, confidence_score, fluency_score, grammar_score, professionalism_score, behavioral_score, ai_summary, questions, answers } = req.body;
  const candidate_id = req.user.id;

  try {
    const db = await getDb();

    const existing = await db.communicationResult.findFirst({ where: { candidateId: candidate_id } });

    // Resolve job_id from user's assigned assessment if not provided
    let resolvedJobId = job_id;
    if (!resolvedJobId || resolvedJobId === '1' || resolvedJobId === 1) {
      const user = await db.user.findUnique({ where: { id: candidate_id }, select: { assignedAssessmentId: true } });
      if (user?.assignedAssessmentId) {
        const assessment = await db.assessment.findUnique({ where: { id: user.assignedAssessmentId }, select: { jobId: true } });
        resolvedJobId = assessment?.jobId || null;
      } else {
        resolvedJobId = null;
      }
    }

    const data = {
      communicationScore: Number(communication_score || 0),
      confidenceScore: Number(confidence_score || 0),
      fluencyScore: Number(fluency_score || 0),
      grammarScore: Number(grammar_score || 0),
      professionalismScore: Number(professionalism_score || 0),
      behavioralScore: Number(behavioral_score || 0),
      aiSummary: ai_summary || '',
      questions: questions || [],
      answers: answers || []
    };

    if (existing) {
      await db.communicationResult.update({ where: { id: existing.id }, data });
    } else {
      await db.communicationResult.create({
        data: { candidateId: candidate_id, jobId: resolvedJobId, ...data }
      });
    }

    // Sync candidate communication round table
    await syncAssignment(candidate_id, 'communication', null, 'completed', Number(communication_score || 0));

    return res.json({ message: 'Communication answers saved successfully.' });
  } catch (error) {
    console.error('Error saving communication result:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Log warning / track assessment attempt
 */
export async function logWarning(req, res) {
  const { assessment_id, status, warnings_count } = req.body;
  const candidate_id = req.user.id;

  if (!assessment_id) {
    return res.status(400).json({ message: 'assessment_id is required.' });
  }

  try {
    const db = await getDb();
    const existing = await db.assessmentAttempt.findFirst({
      where: { assessmentId: assessment_id, candidateId: candidate_id }
    });

    if (existing) {
      const updatedWarnings = warnings_count !== undefined ? Number(warnings_count) : ((existing.warningsCount || 0) + 1);
      const updateData = { 
        warningsCount: updatedWarnings, 
        status: status || existing.status 
      };
      
      // If candidate is starting a fresh attempt, reset the section start times and completion status
      if (status === 'started') {
        updateData.mcqStartedAt = null;
        updateData.codingStartedAt = null;
        updateData.communicationStartedAt = null;
        updateData.completedAt = null;
        updateData.startedAt = new Date();
      }

      await db.assessmentAttempt.update({
        where: { id: existing.id },
        data: updateData
      });
      return res.json({ message: 'Attempt updated.', warnings_count: updatedWarnings });
    } else {
      await db.assessmentAttempt.create({
        data: {
          candidateId: candidate_id,
          assessmentId: assessment_id,
          status: status || 'started',
          startedAt: new Date(),
          warningsCount: Number(warnings_count || 0)
        }
      });
      return res.json({ message: 'Attempt logged.', warnings_count: Number(warnings_count || 0) });
    }
  } catch (error) {
    console.error('Error logging warning attempt:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Start a specific assessment section
 */
export async function startSection(req, res) {
  const { assessment_id, section } = req.body;
  const candidate_id = req.user.id;

  if (!assessment_id || !section) {
    return res.status(400).json({ message: 'assessment_id and section are required.' });
  }

  try {
    const db = await getDb();
    const now = new Date();
    const existing = await db.assessmentAttempt.findFirst({
      where: { assessmentId: assessment_id, candidateId: candidate_id }
    });

    // Prisma field names for each section
    const sectionFieldMap = { mcq: 'mcqStartedAt', coding: 'codingStartedAt', communication: 'communicationStartedAt' };
    const prismaField = sectionFieldMap[section];

    if (!existing) {
      const createData = {
        candidateId: candidate_id,
        assessmentId: assessment_id,
        status: 'started',
        startedAt: now,
        warningsCount: 0
      };
      if (prismaField) createData[prismaField] = now;
      await db.assessmentAttempt.create({ data: createData });
      return res.json({ message: `Section ${section} started.`, started_at: now.toISOString() });
    } else {
      // If already started, don't overwrite
      if (prismaField && existing[prismaField]) {
        return res.json({ message: `Section ${section} already started.`, started_at: existing[prismaField].toISOString() });
      }
      const updateData = {};
      if (prismaField) updateData[prismaField] = now;
      await db.assessmentAttempt.update({ where: { id: existing.id }, data: updateData });
      return res.json({ message: `Section ${section} started.`, started_at: now.toISOString() });
    }
  } catch (error) {
    console.error('Error starting section:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Submit assessment: Calculates scores, updates status to completed
 */
export async function submitAssessment(req, res) {
  const { assessment_id } = req.body;
  const candidate_id = req.user.id;

  if (!assessment_id) {
    return res.status(400).json({ message: 'assessment_id is required.' });
  }

  try {
    const db = await getDb();

    if (assessment_id === 'communication') {
      await db.user.update({
        where: { id: candidate_id },
        data: { assessmentStatus: 'completed', pipelineStage: 'Communication Round Completed' }
      });

      const commResult = await db.communicationResult.findFirst({
        where: { candidateId: candidate_id }
      });
      const commScore = commResult ? Number(commResult.communicationScore || 0) : 80;

      const existingReport = await db.interviewReport.findFirst({ where: { candidateId: candidate_id } });
      const passed = commScore >= 70;

      const reportData = {
        candidateId: candidate_id,
        jobId: null,
        jobRole: 'Communication Candidate',
        questions: [],
        answers: [],
        communicationScore: commScore,
        technicalScore: 0,
        confidenceScore: commResult?.confidenceScore ?? 80,
        behaviorScore: commResult?.behavioralScore ?? 80,
        overallScore: commScore,
        aiRecommendation: passed ? 'Hire' : 'Reject',
        behavioralAssessment: commResult?.aiSummary ?? 'Communication round completed.',
        mcqScore: 0,
        mcqAnswers: {}
      };

      if (existingReport) {
        await db.interviewReport.update({
          where: { id: existingReport.id },
          data: {
            overallScore: commScore,
            aiRecommendation: passed ? 'Hire' : 'Reject',
            communicationScore: commScore,
            confidenceScore: commResult?.confidenceScore ?? 80,
            behavioralAssessment: commResult?.aiSummary ?? 'Communication round completed.'
          }
        });
      } else {
        await db.interviewReport.create({
          data: reportData
        });
      }

      const attempt = await db.assessmentAttempt.findFirst({
        where: { assessmentId: assessment_id, candidateId: candidate_id }
      });
      if (attempt) {
        await db.assessmentAttempt.update({
          where: { id: attempt.id },
          data: { status: 'completed', completedAt: new Date() }
        });
      }

      // Sync candidate evaluation status
      await syncEvaluation(candidate_id, commScore, passed ? 'passed' : 'failed');

      return res.json({
        message: 'Assessment submitted successfully.',
        results: { mcqScore: 0, codingScore: 0, commScore, overallScore: commScore, passed, eligibilityStatus: passed ? 'Qualified' : 'Rejected' }
      });
    }

    // 1. Fetch Assessment
    const assessment = await db.assessment.findUnique({ where: { id: assessment_id } });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found.' });

    let mcq_questions = [];
    try {
      mcq_questions = Array.isArray(assessment.mcqQuestions)
        ? assessment.mcqQuestions
        : JSON.parse(assessment.mcqQuestions || '[]');
    } catch (e) {}

    // 2. Fetch candidate MCQ answers via Prisma
    const technicalResult = await db.technicalResult.findFirst({
      where: { assessmentId: assessment_id, candidateId: candidate_id }
    });

    let candidateMcqAnswers = {};
    if (technicalResult?.mcqAnswers) {
      candidateMcqAnswers = typeof technicalResult.mcqAnswers === 'string'
        ? JSON.parse(technicalResult.mcqAnswers)
        : technicalResult.mcqAnswers;
    }

    // 3. Calculate MCQ Score
    let correctCount = 0;
    mcq_questions.forEach((q, idx) => {
      const qId = q.id || idx + 1;
      const candidateAns = candidateMcqAnswers[qId];
      if (candidateAns !== undefined && q.correct_answer !== undefined) {
        if (String(candidateAns).trim().toLowerCase() === String(q.correct_answer).trim().toLowerCase()) {
          correctCount++;
        }
      }
    });
    const mcqScore = mcq_questions.length > 0 ? Math.round((correctCount / mcq_questions.length) * 100) : 0;

    // Update/create technical result with final score
    if (technicalResult) {
      await db.technicalResult.update({
        where: { id: technicalResult.id },
        data: { mcqScore, status: 'completed', completedAt: new Date() }
      });
    } else {
      await db.technicalResult.create({
        data: {
          assessmentId: assessment_id,
          candidateId: candidate_id,
          jobId: assessment.jobId || null,
          mcqAnswers: candidateMcqAnswers,
          mcqScore,
          startedAt: new Date(),
          completedAt: new Date(),
          status: 'completed'
        }
      });
    }

    // 4. Fetch coding correctness scores
    const candidateCodingResults = await db.codingResult.findMany({
      where: { assessmentId: assessment_id, candidateId: candidate_id }
    });
    let totalCodingScore = 0;
    candidateCodingResults.forEach(r => { totalCodingScore += Number(r.correctnessScore || 0); });
    const codingQuestionsCount = assessment.codingCount || 1;
    const codingScore = Math.round(totalCodingScore / codingQuestionsCount);

    // 5. Fetch communication scores
    const commResult = await db.communicationResult.findFirst({
      where: { candidateId: candidate_id }
    });
    const commScore = commResult ? Number(commResult.communicationScore || 0) : 0;

    // 6. Calculate overall score (MCQ 40%, Coding 40%, Communication 20%)
    const overallScore = Math.round((mcqScore * 0.4) + (codingScore * 0.4) + (commScore * 0.2));
    const overallPassPct = assessment.overallPassPct || 75;
    const passed = overallScore >= overallPassPct;

    // 7. Update user assessment status
    await db.user.update({
      where: { id: candidate_id },
      data: { assessmentStatus: 'completed', pipelineStage: 'Technical Assessment Completed' }
    });

    // 8. Upsert InterviewReport for recruiter dashboard display
    const interviewQuestions = mcq_questions.map(q => q.question || '');
    const interviewAnswers = mcq_questions.map((q, idx) => candidateMcqAnswers[q.id || idx + 1] || '');

    const existingReport = await db.interviewReport.findFirst({ where: { candidateId: candidate_id } });
    if (existingReport) {
      await db.interviewReport.update({
        where: { id: existingReport.id },
        data: {
          mcqScore,
          overallScore,
          aiRecommendation: passed ? 'Hire' : 'Reject',
          communicationScore: commScore,
          technicalScore: codingScore,
          confidenceScore: commResult?.confidenceScore ?? 80,
          mcqAnswers: candidateMcqAnswers
        }
      });
    } else {
      await db.interviewReport.create({
        data: {
          candidateId: candidate_id,
          jobId: assessment.jobId || null,
          jobRole: assessment.title || 'Software Engineer',
          questions: interviewQuestions,
          answers: interviewAnswers,
          communicationScore: commScore,
          technicalScore: codingScore,
          confidenceScore: commResult?.confidenceScore ?? 80,
          behaviorScore: commResult?.behavioralScore ?? 80,
          overallScore,
          aiRecommendation: passed ? 'Hire' : 'Reject',
          behavioralAssessment: commResult?.aiSummary ?? 'Technical assessment completed.',
          mcqScore,
          mcqAnswers: candidateMcqAnswers
        }
      });
    }

    // 9. Mark attempt as completed
    const attempt = await db.assessmentAttempt.findFirst({
      where: { assessmentId: assessment_id, candidateId: candidate_id }
    });
    if (attempt) {
      await db.assessmentAttempt.update({
        where: { id: attempt.id },
        data: { status: 'completed', completedAt: new Date() }
      });
    }

    // Sync candidate evaluation status
    await syncEvaluation(candidate_id, overallScore, passed ? 'passed' : 'failed');

    return res.json({
      message: 'Assessment submitted successfully.',
      results: { mcqScore, codingScore, commScore, overallScore, passed, eligibilityStatus: passed ? 'Qualified' : 'Rejected' }
    });
  } catch (error) {
    console.error('Error submitting assessment:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Get final result summary
 */
export async function getResult(req, res) {
  const candidate_id = req.user.id;

  try {
    const db = await getDb();

    const user = await db.user.findUnique({ where: { id: candidate_id } });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.assessment_type === 'communication') {
      const commResult = await db.communicationResult.findFirst({
        where: { candidateId: candidate_id }
      });
      const commScore = commResult ? Number(commResult.communicationScore || 0) : 0;
      const passed = commScore >= 70;

      return res.json({
        assessment_title: 'AI Communication Assessment',
        mcqScore: 0,
        codingScore: 0,
        commScore,
        overallScore: commScore,
        overallPassPct: 70,
        passed,
        status: user.assessmentStatus || 'pending',
        answers: {}
      });
    }

    if (!user.assignedAssessmentId) {
      return res.status(404).json({ message: 'No assessment associated with this account.' });
    }

    const assessment = await db.assessment.findUnique({ where: { id: user.assignedAssessmentId } });
    if (!assessment) return res.status(404).json({ message: 'Assessment not found.' });

    const techResult = await db.technicalResult.findFirst({
      where: { assessmentId: user.assignedAssessmentId, candidateId: candidate_id }
    });
    const codingResults = await db.codingResult.findMany({
      where: { assessmentId: user.assignedAssessmentId, candidateId: candidate_id }
    });
    const commResult = await db.communicationResult.findFirst({
      where: { candidateId: candidate_id }
    });

    const mcqScore = techResult ? Number(techResult.mcqScore || 0) : 0;
    let totalCodingScore = 0;
    codingResults.forEach(r => { totalCodingScore += Number(r.correctnessScore || 0); });
    const codingScore = Math.round(totalCodingScore / (assessment.codingCount || 1));
    const commScore = commResult ? Number(commResult.communicationScore || 0) : 0;
    const overallScore = Math.round((mcqScore * 0.4) + (codingScore * 0.4) + (commScore * 0.2));
    const passed = overallScore >= (assessment.overallPassPct || 75);

    // Also return answers for MCQ pre-load
    const answers = techResult?.mcqAnswers || {};

    return res.json({
      assessment_title: assessment.title,
      mcqScore,
      codingScore,
      commScore,
      overallScore,
      overallPassPct: assessment.overallPassPct || 75,
      passed,
      status: user.assessmentStatus || 'pending',
      answers
    });
  } catch (error) {
    console.error('Error fetching result summary:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

/**
 * Get all candidates' assessment results (recruiter view)
 */
export async function getAllCandidateResults(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;

    let candidateWhere = { role: 'candidate' };

    if (companyId) {
      const companyJobs = await db.job.findMany({ where: { companyId }, select: { id: true } });
      const jobIds = companyJobs.map(j => j.id);

      const companyAssessments = await db.assessment.findMany({ where: { companyId }, select: { id: true } });
      const assessmentIds = companyAssessments.map(a => a.id);

      const jobApps = await db.jobApplication.findMany({
        where: { jobId: { in: jobIds }, candidateId: { not: null } },
        select: { candidateId: true }
      });
      const apps = await db.application.findMany({
        where: { jobId: { in: jobIds } },
        select: { candidateId: true }
      });

      const directoryCandidates = await db.directoryCandidate.findMany({
        where: { companyId },
        select: { email: true }
      });
      const companyEmails = directoryCandidates.map(c => c.email?.toLowerCase().trim()).filter(Boolean);

      const candidateIds = Array.from(new Set([
        ...jobApps.map(a => a.candidateId),
        ...apps.map(a => a.candidateId)
      ].filter(Boolean)));

      candidateWhere = {
        role: 'candidate',
        OR: [
          { id: { in: candidateIds } },
          { assignedAssessmentId: { in: assessmentIds } },
          { email: { in: companyEmails, mode: 'insensitive' } }
        ]
      };
    } else if (req.user?.id) {
      const recruiterJobs = await db.job.findMany({ where: { recruiterId: req.user.id }, select: { id: true } });
      const jobIds = recruiterJobs.map(j => j.id);

      const recruiterAssessments = await db.assessment.findMany({ where: { createdBy: req.user.id }, select: { id: true } });
      const assessmentIds = recruiterAssessments.map(a => a.id);

      const jobApps = await db.jobApplication.findMany({
        where: { jobId: { in: jobIds }, candidateId: { not: null } },
        select: { candidateId: true }
      });
      const apps = await db.application.findMany({
        where: { jobId: { in: jobIds } },
        select: { candidateId: true }
      });

      const directoryCandidates = await db.directoryCandidate.findMany({
        select: { email: true }
      });
      const companyEmails = directoryCandidates.map(c => c.email?.toLowerCase().trim()).filter(Boolean);

      const candidateIds = Array.from(new Set([
        ...jobApps.map(a => a.candidateId),
        ...apps.map(a => a.candidateId)
      ].filter(Boolean)));

      candidateWhere = {
        role: 'candidate',
        OR: [
          { id: { in: candidateIds } },
          { assignedAssessmentId: { in: assessmentIds } },
          { email: { in: companyEmails, mode: 'insensitive' } }
        ]
      };
    }

    const candidates = await db.user.findMany({
      where: candidateWhere
    });

    const techResults = await db.technicalResult.findMany();
    const codingResults = await db.codingResult.findMany();
    const commResults = await db.communicationResult.findMany();
    const attempts = await db.assessmentAttempt.findMany();
    const assessments = await db.assessment.findMany();
    const reports = await db.interviewReport.findMany();

    const results = candidates.map(candidate => {
      const assessmentId = candidate.assignedAssessmentId;
      const assessment = assessments.find(a => a.id === assessmentId);

      const techResult = techResults.find(r =>
        r.assessmentId === assessmentId && r.candidateId === candidate.id
      );
      const userCodingResults = codingResults.filter(r =>
        r.assessmentId === assessmentId && r.candidateId === candidate.id
      );
      const commResult = commResults.find(r => r.candidateId === candidate.id);
      const attempt = attempts.find(a =>
        a.assessmentId === assessmentId && a.candidateId === candidate.id
      );
      const report = reports.find(rep => rep.candidateId === candidate.id);

      const mcqScore = techResult ? Number(techResult.mcqScore || 0) : null;
      
      let mcqCorrect = null;
      let mcqTotal = null;
      if (techResult && techResult.mcqAnswers) {
        try {
          const ansList = Array.isArray(techResult.mcqAnswers) 
            ? techResult.mcqAnswers 
            : JSON.parse(techResult.mcqAnswers || '[]');
          mcqTotal = ansList.length;
          mcqCorrect = ansList.filter(a => a.isCorrect === true || a.isCorrect === 'true' || a.correct === true).length;
        } catch (e) {
          mcqCorrect = 0;
          mcqTotal = 0;
        }
      }

      let totalCodingScore = 0;
      userCodingResults.forEach(r => { totalCodingScore += Number(r.correctnessScore || 0); });
      const codingScore = userCodingResults.length > 0
        ? Math.round(totalCodingScore / Math.max(userCodingResults.length, 1))
        : null;

      const commScore = commResult ? Number(commResult.communicationScore || 0) : null;
      const fluencyScore = commResult ? Number(commResult.fluencyScore || 0) : null;
      const grammarScore = commResult ? Number(commResult.grammarScore || 0) : null;

      const hasAnyScore = mcqScore !== null || codingScore !== null || commScore !== null;
      let overallScore = report ? report.overallScore : null;
      if (overallScore === null && hasAnyScore && candidate.assessmentStatus === 'completed') {
        overallScore = Math.round(
          ((mcqScore || 0) * 0.4) +
          ((codingScore || 0) * 0.4) +
          ((commScore || 0) * 0.2)
        );
      }

      const passThreshold = assessment?.overallPassPct || 75;
      const passed = overallScore !== null ? (report ? (report.aiRecommendation === 'Hire' || overallScore >= passThreshold) : overallScore >= passThreshold) : null;

      return {
        id: candidate.id,
        name: candidate.name,
        email: candidate.email,
        assessmentTitle: assessment?.title || 'N/A',
        status: candidate.assessmentStatus || attempt?.status || 'pending',
        completedAt: attempt?.completedAt || null,
        startedAt: attempt?.startedAt || null,
        mcqScore,
        mcqCorrect,
        mcqTotal,
        codingScore,
        commScore,
        fluencyScore,
        grammarScore,
        overallScore,
        passThreshold,
        passed,
        warningsCount: attempt?.warningsCount || 0,
      };
    });

    results.sort((a, b) => {
      if (a.overallScore !== null && b.overallScore !== null) return b.overallScore - a.overallScore;
      if (a.overallScore !== null) return -1;
      if (b.overallScore !== null) return 1;
      return 0;
    });

    return res.json(results);
  } catch (error) {
    console.error('Error fetching all candidate results:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
}

