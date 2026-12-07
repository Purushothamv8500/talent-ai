import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();
const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL or DIRECT_URL is required for Prisma PostgreSQL adapter initialization.');
}
const prisma = new PrismaClient({
  adapter: new PrismaPg(connectionString)
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '..', 'data');

function parseJson(value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return value;
    }
  }
  return value;
}

function parseDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toStringId(value) {
  if (value === null || value === undefined) return null;
  return String(value);
}

async function readJsonFile(fileName) {
  try {
    const filePath = path.join(dataDir, fileName);
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`Skipped missing or unreadable file: ${fileName}`);
    return [];
  }
}

async function importUsers() {
  const rows = await readJsonFile('users.json');
  const legacyUserMap = new Map();

  for (const row of rows) {
    const email = row.email?.toString().trim().toLowerCase();
    if (!email) continue;

    const userData = {
      id: toStringId(row.id),
      email,
      name: row.name ?? '',
      passwordHash: row.password_hash ?? null,
      role: row.role ?? 'candidate',
      emailVerified: Boolean(row.emailVerified),
      status: row.status ?? 'active',
      failedLoginAttempts: Number(row.failedLoginAttempts ?? 0),
      lockUntil: parseDate(row.lockUntil),
      resetToken: row.resetToken ?? null,
      resetTokenExpires: parseDate(row.resetTokenExpires),
      assessmentLinkExpiry: parseDate(row.assessment_link_expiry),
      assessmentStatus: row.assessment_status ?? null,
      assignedAssessmentId: row.assigned_assessment_id ? String(row.assigned_assessment_id) : null,
      pipelineStage: row.pipeline_stage ?? null,
      assessmentType: row.assessment_type ?? null,
      invitationStatus: row.invitation_status ?? null,
      company: row.company ?? null,
      jobTitle: row.jobTitle ?? null,
      currentRole: row.currentRole ?? null,
      experience: row.experience ?? null
    };

    const { id: _, ...updateData } = userData;
    console.log(`[DEBUG_USER] row.id: ${row.id}, email: ${email}`);
    const user = await prisma.user.upsert({
      where: { email },
      update: updateData,
      create: userData
    });

    if (row.id != null) {
      legacyUserMap.set(toStringId(row.id), user.id);
    }
  }

  return legacyUserMap;
}

async function importRefreshTokens(legacyUserMap) {
  const rows = await readJsonFile('users.json');
  let created = 0;

  for (const row of rows) {
    if (!row.refreshToken) continue;
    const userId = legacyUserMap.get(toStringId(row.id));
    if (!userId) continue;

    const expiresAt = parseDate(row.refreshTokenExpires) ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const token = row.refreshToken.toString();

    try {
      await prisma.refreshToken.upsert({
        where: { token },
        update: { expiresAt, revoked: false, userId },
        create: {
          id: crypto.randomUUID(),
          token,
          userId,
          expiresAt,
          revoked: false
        }
      });
    } catch (err) {
      console.error(`Failed to upsert RefreshToken for legacy row ID: ${row.id}, mapped userId: ${userId}, token: ${token.substring(0, 15)}...`);
      throw err;
    }

    created += 1;
  }

  return created;
}

async function importJobs(legacyUserMap) {
  const rows = await readJsonFile('jobs.json');
  const legacyJobMap = new Map();

  for (const row of rows) {
    const jobData = {
      id: toStringId(row.id),
      title: row.title ?? '',
      company: row.company ?? '',
      location: row.location ?? '',
      type: row.type ?? '',
      experience: row.experience ?? '',
      salary: row.salary ?? null,
      department: row.department ?? null,
      description: row.description ?? null,
      responsibilities: parseJson(row.responsibilities) ?? [],
      skills: parseJson(row.skills) ?? [],
      recruiterId: legacyUserMap.get(toStringId(row.recruiter_id)) ?? null,
      createdAt: parseDate(row.created_at) ?? undefined
    };

    const job = await prisma.job.upsert({
      where: { id: jobData.id },
      update: jobData,
      create: jobData
    });
    legacyJobMap.set(jobData.id, job.id);
  }

  return legacyJobMap;
}

async function importAssessments(legacyUserMap, legacyJobMap) {
  const rows = await readJsonFile('assessments.json');
  const legacyAssessmentMap = new Map();

  for (const row of rows) {
    const assessmentData = {
      id: toStringId(row.id),
      title: row.title ?? '',
      jobId: row.job_id != null ? legacyJobMap.get(toStringId(row.job_id)) : null,
      createdBy: row.created_by != null ? legacyUserMap.get(toStringId(row.created_by)) : null,
      durationMinutes: row.duration_minutes != null ? Number(row.duration_minutes) : null,
      mcqCount: row.mcq_count != null ? Number(row.mcq_count) : null,
      codingDifficulty: row.coding_difficulty ?? null,
      codingCount: row.coding_count != null ? Number(row.coding_count) : null,
      techPassPct: row.tech_pass_pct != null ? Number(row.tech_pass_pct) : null,
      codingPassPct: row.coding_pass_pct != null ? Number(row.coding_pass_pct) : null,
      overallPassPct: row.overall_pass_pct != null ? Number(row.overall_pass_pct) : null,
      status: row.status ?? null,
      mcqQuestions: parseJson(row.mcq_questions) ?? [],
      codingQuestions: parseJson(row.coding_questions) ?? [],
      createdAt: parseDate(row.created_at) ?? undefined
    };

    const assessment = await prisma.assessment.upsert({
      where: { id: assessmentData.id },
      update: assessmentData,
      create: assessmentData
    });
    legacyAssessmentMap.set(assessmentData.id, assessment.id);
  }

  return legacyAssessmentMap;
}

async function importResumes(legacyUserMap, legacyJobMap) {
  const rows = await readJsonFile('resumes.json');
  for (const row of rows) {
    const resumeData = {
      id: toStringId(row.id),
      candidateId: legacyUserMap.get(toStringId(row.candidate_id)) ?? null,
      jobId: row.job_id != null ? legacyJobMap.get(toStringId(row.job_id)) : null,
      filename: row.filename ?? '',
      fileSize: row.file_size != null ? Number(row.file_size) : null,
      fileType: row.file_type ?? null,
      extractedText: row.extracted_text ?? null,
      parsedSkills: parseJson(row.parsed_skills) ?? [],
      atsScore: row.ats_score != null ? Number(row.ats_score) : 0,
      missingKeywords: parseJson(row.missing_keywords) ?? [],
      recommendations: parseJson(row.recommendations) ?? [],
      eligibilityStatus: row.eligibility_status ?? 'pending',
      simulatedEmail: parseJson(row.simulated_email) ?? null,
      jobTitle: row.job_title ?? null,
      company: row.company ?? null,
      createdAt: parseDate(row.created_at) ?? undefined
    };

    await prisma.resume.upsert({
      where: { id: resumeData.id },
      update: resumeData,
      create: resumeData
    });
  }
}

async function importNotifications(legacyUserMap) {
  const rows = await readJsonFile('notifications.json');
  for (const row of rows) {
    const notificationData = {
      id: toStringId(row.id),
      userId: legacyUserMap.get(toStringId(row.user_id)) ?? null,
      type: row.type ?? '',
      title: row.title ?? '',
      message: row.message ?? '',
      read: Boolean(row.read),
      relatedId: row.related_id != null ? String(row.related_id) : null,
      createdAt: parseDate(row.created_at) ?? undefined
    };

    if (!notificationData.userId) continue;
    await prisma.notification.upsert({
      where: { id: notificationData.id },
      update: notificationData,
      create: notificationData
    });
  }
}

async function importDirectoryCandidates() {
  const rows = await readJsonFile('directory_candidates.json');
  for (const row of rows) {
    const record = {
      id: toStringId(row.id),
      name: row.name ?? '',
      email: row.email ?? null,
      role: row.role ?? row.position ?? null,
      source: row,
      createdAt: parseDate(row.created_at) ?? undefined
    };

    await prisma.directoryCandidate.upsert({
      where: { id: record.id },
      update: record,
      create: record
    });
  }
}

async function importInterviewSchedules(legacyUserMap, legacyJobMap) {
  const rows = await readJsonFile('interview_schedules.json');
  for (const row of rows) {
    const schedule = {
      id: toStringId(row.id),
      candidateId: legacyUserMap.get(toStringId(row.candidate_id)) ?? null,
      jobId: row.job_id != null ? legacyJobMap.get(toStringId(row.job_id)) : null,
      interviewerName: row.interviewer_name ?? null,
      date: parseDate(row.date),
      time: row.time ?? null,
      duration: row.duration != null ? Number(row.duration) : null,
      platform: row.platform ?? null,
      meetingLink: row.meeting_link ?? null,
      notes: row.notes ?? null,
      status: row.status ?? null,
      createdAt: parseDate(row.created_at) ?? undefined
    };

    if (!schedule.candidateId) continue;
    await prisma.interviewSchedule.upsert({
      where: { id: schedule.id },
      update: schedule,
      create: schedule
    });
  }
}

async function importTechnicalResults(legacyUserMap, legacyJobMap) {
  const rows = await readJsonFile('technical_results.json');
  for (const row of rows) {
    const result = {
      id: toStringId(row.id),
      assessmentId: row.assessment_id != null ? toStringId(row.assessment_id) : null,
      candidateId: legacyUserMap.get(toStringId(row.candidate_id)) ?? null,
      jobId: row.job_id != null ? legacyJobMap.get(toStringId(row.job_id)) : null,
      mcqAnswers: parseJson(row.mcq_answers) ?? null,
      mcqScore: row.mcq_score != null ? Number(row.mcq_score) : null,
      startedAt: parseDate(row.started_at),
      completedAt: parseDate(row.completed_at),
      status: row.status ?? null,
      createdAt: parseDate(row.created_at) ?? undefined
    };

    if (!result.candidateId) continue;
    await prisma.technicalResult.upsert({
      where: { id: result.id },
      update: result,
      create: result
    });
  }
}

async function importCommunicationResults(legacyUserMap, legacyJobMap) {
  const rows = await readJsonFile('communication_results.json');
  for (const row of rows) {
    const result = {
      id: toStringId(row.id),
      candidateId: legacyUserMap.get(toStringId(row.candidate_id)) ?? null,
      jobId: row.job_id != null ? legacyJobMap.get(toStringId(row.job_id)) : null,
      communicationScore: row.communication_score != null ? Number(row.communication_score) : null,
      confidenceScore: row.confidence_score != null ? Number(row.confidence_score) : null,
      fluencyScore: row.fluency_score != null ? Number(row.fluency_score) : null,
      grammarScore: row.grammar_score != null ? Number(row.grammar_score) : null,
      professionalismScore: row.professionalism_score != null ? Number(row.professionalism_score) : null,
      behavioralScore: row.behavioral_score != null ? Number(row.behavioral_score) : null,
      aiSummary: row.ai_summary ?? null,
      questions: parseJson(row.questions) ?? [],
      answers: parseJson(row.answers) ?? [],
      createdAt: parseDate(row.created_at) ?? undefined
    };

    if (!result.candidateId) continue;
    await prisma.communicationResult.upsert({
      where: { id: result.id },
      update: result,
      create: result
    });
  }
}

async function importEmailLogs() {
  const rows = await readJsonFile('email_logs.json');
  for (const row of rows) {
    const record = {
      id: toStringId(row.id),
      recipientEmail: row.recipient_email ?? null,
      subject: row.subject ?? null,
      body: row.body ?? null,
      status: row.status ?? null,
      retryCount: row.retry_count != null ? Number(row.retry_count) : null,
      nextRetryAt: parseDate(row.next_retry_at),
      createdAt: parseDate(row.created_at) ?? undefined
    };

    await prisma.emailLog.upsert({
      where: { id: record.id },
      update: record,
      create: record
    });
  }
}

async function importInterviewReports(legacyUserMap, legacyJobMap) {
  const rows = await readJsonFile('interviews.json');
  for (const row of rows) {
    const report = {
      id: toStringId(row.id),
      candidateId: legacyUserMap.get(toStringId(row.candidate_id)) ?? null,
      jobId: row.job_id != null ? legacyJobMap.get(toStringId(row.job_id)) : null,
      jobRole: row.job_role ?? null,
      questions: parseJson(row.questions) ?? [],
      answers: parseJson(row.answers) ?? [],
      questionScores: parseJson(row.question_scores) ?? null,
      communicationScore: row.communication_score != null ? Number(row.communication_score) : 0,
      technicalScore: row.technical_score != null ? Number(row.technical_score) : 0,
      confidenceScore: row.confidence_score != null ? Number(row.confidence_score) : 0,
      behaviorScore: row.behavioral_score != null ? Number(row.behavioral_score) : 0,
      overallScore: row.overall_score != null ? Number(row.overall_score) : 0,
      aiRecommendation: row.ai_recommendation ?? row.overall_recommendation ?? null,
      behavioralAssessment: row.behavioral_assessment ?? null,
      audioRecordings: parseJson(row.audio_recordings) ?? [],
      videoRecordings: parseJson(row.video_recordings) ?? [],
      mcqScore: row.mcq_score != null ? Number(row.mcq_score) : null,
      mcqQuestions: parseJson(row.mcq_questions) ?? null,
      mcqAnswers: parseJson(row.mcq_answers) ?? null,
      fullReport: {
        ...row,
        created_at: undefined,
        candidate_id: undefined,
        job_id: undefined
      },
      createdAt: parseDate(row.created_at) ?? undefined
    };

    if (!report.candidateId) continue;
    const { candidateId, jobId, ...rest } = report;
    await prisma.interviewReport.upsert({
      where: { id: report.id },
      update: {
        ...rest,
        candidate: { connect: { id: candidateId } },
        ...(jobId ? { job: { connect: { id: jobId } } } : {})
      },
      create: {
        ...rest,
        candidate: { connect: { id: candidateId } },
        ...(jobId ? { job: { connect: { id: jobId } } } : {})
      }
    });
  }
}

async function run() {
  try {
    console.log('Connecting to PostgreSQL with Prisma...');
    await prisma.$connect();

    const legacyUserMap = await importUsers();
    console.log(`Imported users: ${legacyUserMap.size}`);

    const refreshCount = await importRefreshTokens(legacyUserMap);
    console.log(`Imported refresh tokens: ${refreshCount}`);

    const legacyJobMap = await importJobs(legacyUserMap);
    console.log(`Imported jobs: ${legacyJobMap.size}`);

    await importAssessments(legacyUserMap, legacyJobMap);
    console.log('Imported assessments.');

    await importResumes(legacyUserMap, legacyJobMap);
    console.log('Imported resumes.');

    await importNotifications(legacyUserMap);
    console.log('Imported notifications.');

    await importDirectoryCandidates();
    console.log('Imported directory candidates.');

    await importInterviewSchedules(legacyUserMap, legacyJobMap);
    console.log('Imported interview schedules.');

    await importTechnicalResults(legacyUserMap, legacyJobMap);
    console.log('Imported technical results.');

    await importCommunicationResults(legacyUserMap, legacyJobMap);
    console.log('Imported communication results.');

    await importEmailLogs();
    console.log('Imported email logs.');

    await importInterviewReports(legacyUserMap, legacyJobMap);
    console.log('Imported interview reports.');

    console.log('JSON to PostgreSQL migration complete.');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

run();
