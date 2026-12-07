import path from 'path';
import fs from 'fs';

// Updated SMTP email address and app password to synapsecareers.ai@gmail.com

// Load .env file manually (dependency-free)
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
    if (process.env.DEBUG === 'true') {
      console.log('.env file loaded successfully.');
    }
  }
} catch (e) {
  console.error('Failed to load .env file:', e);
}

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import { getDb, initDb } from './db.js';
import { authenticateToken, requireRecruiter, requireCompanyAdmin, loginRateLimiter } from './middleware/auth.js';
import * as authController from './controllers/authController.js';
import * as jobController from './controllers/jobController.js';
import * as resumeController from './controllers/resumeController.js';
import * as interviewController from './controllers/interviewController.js';
import * as assessmentController from './controllers/assessmentController.js';
import * as communicationController from './controllers/communicationController.js';
import * as scheduleController from './controllers/scheduleController.js';
import * as pipelineController from './controllers/pipelineController.js';
import * as bcgController from './controllers/bcgController.js';
import * as questionController from './controllers/questionController.js';
import * as candidateController from './controllers/candidateController.js';
import * as invitationController from './controllers/invitationController.js';
import * as careersController from './controllers/careersController.js';
import * as companyController from './controllers/companyController.js';
import * as teamController from './controllers/teamController.js';
import * as notificationService from './services/notificationService.js';
import { startEmailRetryWorker, executeEmailSend } from './services/emailService.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Setup upload directory
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

// Middleware
app.use((req, res, next) => {
  res.on('finish', () => {
    console.log(`[SERVER] ${req.method} ${req.url} - Status: ${res.statusCode}`);
  });
  next();
});
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:5176', 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR));

// Auth routes
app.post('/api/auth/register', authController.register);
app.post('/api/auth/verify-email', authController.verifyEmail);
app.post('/api/auth/login', loginRateLimiter, authController.login);
app.post('/api/auth/google', authController.googleLogin);
app.post('/api/auth/refresh', authController.refresh);
app.post('/api/auth/logout', authController.logout);
app.post('/api/auth/forgot-password', authController.forgotPassword);
app.post('/api/auth/reset-password', authController.resetPassword);
app.get('/api/auth/me', authenticateToken, authController.getProfile);

// Company routes (Phase 1 - Multi-tenant foundation)
app.get('/api/company/me', authenticateToken, requireRecruiter, companyController.getMyCompany);
app.put('/api/company/me', authenticateToken, requireRecruiter, companyController.updateMyCompany);

// Company routes (Phase 3 - Branding & Company Management)
app.get('/api/company/profile', authenticateToken, requireRecruiter, companyController.getCompanyProfile);
app.put('/api/company/profile', authenticateToken, requireRecruiter, companyController.updateCompanyProfile);
app.post('/api/company/logo', authenticateToken, requireRecruiter, upload.single('logo'), companyController.uploadLogo);
app.post('/api/company/banner', authenticateToken, requireRecruiter, upload.single('banner'), companyController.uploadBanner);

// Company routes — Public routes (Phase 2 - Careers Page Integration)
app.get('/api/companies/:companySlug', companyController.getPublicCompanyProfile);
app.get('/api/companies/:companySlug/jobs', companyController.getPublicCompanyJobs);
app.get('/api/companies/:companySlug/jobs/:jobId', companyController.getPublicCompanyJobDetails);

// Company routes — Public API aliases (Phase 5 - Public Website)
app.get('/api/public/company/:companySlug', companyController.getPublicCompanyProfile);
app.get('/api/public/company/:companySlug/jobs', companyController.getPublicCompanyJobs);
app.get('/api/public/company/:companySlug/jobs/:jobId', companyController.getPublicCompanyJobDetails);
app.post('/api/public/jobs/:jobId/apply', upload.single('resume'), careersController.submitApplication);

// XML Sitemap (Phase 5)
app.get('/sitemap.xml', async (req, res) => {
  try {
    const db = await getDb();
    const companies = await db.company.findMany({ where: { status: 'active' } });
    const jobs = await db.job.findMany({ where: { status: 'published' }, include: { companyRef: true } });
    
    // Get frontend URL from settings, fallback to headers
    const settings = await db.platformSettings.findUnique({ where: { id: 'default' } });
    const baseUrl = settings?.general?.siteUrl || `${req.protocol}://${req.get('host')}`;

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    for (const company of companies) {
      const compBase = `${baseUrl}/company/${company.slug}`;
      xml += `
  <url>
    <loc>${compBase}</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${compBase}/about</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${compBase}/services</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${compBase}/careers</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${compBase}/contact</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`;
    }

    for (const job of jobs) {
      if (job.companyRef) {
        const jobUrl = `${baseUrl}/company/${job.companyRef.slug}/jobs/${job.id}`;
        xml += `
  <url>
    <loc>${jobUrl}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
      }
    }

    xml += `\n</urlset>`;
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.status(500).send('Error generating sitemap');
  }
});

// Company routes — Team Management & Invitations (Phase 4)
app.post('/api/company/team/invite', authenticateToken, requireRecruiter, requireCompanyAdmin, teamController.inviteTeamMember);
app.get('/api/company/team', authenticateToken, requireRecruiter, teamController.getTeamMembers);
app.put('/api/company/team/:userId/role', authenticateToken, requireRecruiter, requireCompanyAdmin, teamController.updateTeamMemberRole);
app.put('/api/company/team/:userId/status', authenticateToken, requireRecruiter, requireCompanyAdmin, teamController.updateTeamMemberStatus);
app.delete('/api/company/team/:userId', authenticateToken, requireRecruiter, requireCompanyAdmin, teamController.removeTeamMember);
app.post('/api/company/team/invitations/:token/accept', teamController.acceptInvitation);
app.get('/api/company/team/invitations/:token', teamController.getInvitationByToken);
app.get('/api/company/team/invitations', authenticateToken, requireRecruiter, requireCompanyAdmin, teamController.getInvitations);
app.delete('/api/company/team/invitations/:id', authenticateToken, requireRecruiter, requireCompanyAdmin, teamController.cancelInvitation);


// Jobs routes
app.get('/api/jobs', authenticateToken, requireRecruiter, jobController.getJobs);
app.get('/api/jobs/:id', authenticateToken, requireRecruiter, jobController.getJob);
app.post('/api/jobs', authenticateToken, requireRecruiter, jobController.createJob);
app.put('/api/jobs/:id', authenticateToken, requireRecruiter, jobController.updateJob);
app.delete('/api/jobs/:id', authenticateToken, requireRecruiter, jobController.deleteJob);

// Careers Portal — Public routes (no auth)
app.get('/api/careers/jobs', careersController.getPublicJobs);
app.get('/api/careers/jobs/:id', careersController.getPublicJob);
app.post('/api/careers/apply', upload.single('resume'), careersController.submitApplication);

// Careers Portal — Recruiter routes
app.get('/api/recruiter/jobs', authenticateToken, requireRecruiter, careersController.getRecruiterJobs);
app.patch('/api/careers/jobs/:id/status', authenticateToken, requireRecruiter, careersController.updateJobStatus);
app.get('/api/careers/applications', authenticateToken, requireRecruiter, careersController.getAllApplications);
app.patch('/api/careers/applications/:id/status', authenticateToken, requireRecruiter, careersController.updateApplicationStatus);

// Resume routes
// API bypass validation is enforced because upload.single('resume') processes the file first, 
// and then the controller asserts presence of req.file, type, and size constraints.
app.post('/api/resumes/analyze', authenticateToken, upload.single('resume'), resumeController.analyzeResume);

// Transcription route utilizing OpenAI Whisper
app.post('/api/transcribe', authenticateToken, upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No audio file uploaded.' });
    }

    const audioPath = req.file.path;
    const fileBuffer = fs.readFileSync(audioPath);
    const blob = new Blob([fileBuffer], { type: req.file.mimetype || 'audio/webm' });
    
    const formData = new FormData();
    formData.append('file', blob, 'audio.webm');
    formData.append('model', 'whisper-1');

    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: formData
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenAI Whisper transcription error:', errorData);
      return res.status(response.status).json({ 
        message: 'Transcription failed at OpenAI.', 
        error: errorData 
      });
    }

    const result = await response.json();
    
    try {
      fs.unlinkSync(audioPath);
    } catch (e) {}

    return res.json({ text: result.text });

  } catch (error) {
    console.error('Transcription route error:', error);
    return res.status(500).json({ message: 'Internal server error during transcription.' });
  }
});

// Interview routes
app.post('/api/interviews/report', authenticateToken, interviewController.createInterviewReport);
app.get('/api/interviews/assessments', authenticateToken, requireRecruiter, interviewController.getAssessments);

// Assessment routes
app.post('/api/assessments', authenticateToken, requireRecruiter, assessmentController.createAssessment);
app.get('/api/assessments', authenticateToken, requireRecruiter, assessmentController.getAssessments);
app.get('/api/assessments/my-assessment', authenticateToken, assessmentController.getCandidateAssessment);
app.get('/api/assessments/:id', authenticateToken, assessmentController.getAssessmentById);
app.put('/api/assessments/:id', authenticateToken, requireRecruiter, assessmentController.updateAssessment);
app.post('/api/assessments/:id/duplicate', authenticateToken, requireRecruiter, assessmentController.duplicateAssessment);
app.delete('/api/assessments/:id', authenticateToken, requireRecruiter, assessmentController.deleteAssessment);
app.post('/api/assessments/:id/assign', authenticateToken, requireRecruiter, assessmentController.assignAssessment);
app.get('/api/assessments/:id/submissions', authenticateToken, requireRecruiter, assessmentController.getSubmissions);
app.post('/api/assessments/submit-technical', authenticateToken, assessmentController.submitTechnicalResult);
app.post('/api/assessments/submit-coding', authenticateToken, assessmentController.submitCodingResult);

// Candidate routes
app.post('/api/candidate/login', candidateController.login);
app.get('/api/candidate/profile', authenticateToken, candidateController.getProfile);
app.get('/api/candidate/assessment', authenticateToken, candidateController.getAssessment);
app.post('/api/candidate/save-answer', authenticateToken, candidateController.saveAnswer);
app.post('/api/candidate/save-code', authenticateToken, candidateController.saveCode);
app.post('/api/candidate/save-recording', authenticateToken, candidateController.saveRecording);
app.post('/api/candidate/log-warning', authenticateToken, candidateController.logWarning);
app.post('/api/candidate/start-section', authenticateToken, candidateController.startSection);
app.post('/api/candidate/submit', authenticateToken, candidateController.submitAssessment);
app.get('/api/candidate/result', authenticateToken, candidateController.getResult);
app.get('/api/recruiter/candidate-results', authenticateToken, requireRecruiter, candidateController.getAllCandidateResults);

// Question Bank Routes
app.get('/api/questions', authenticateToken, requireRecruiter, questionController.getQuestionBank);
app.post('/api/questions/generate', authenticateToken, requireRecruiter, questionController.generateNewQuestions);
app.post('/api/questions/save', authenticateToken, requireRecruiter, questionController.saveGeneratedQuestions);

// Communication routes
app.post('/api/communication/invite', authenticateToken, requireRecruiter, communicationController.inviteCommunicationRound);
app.post('/api/communication/submit', authenticateToken, communicationController.submitCommunicationResult);
app.get('/api/communication/results', authenticateToken, requireRecruiter, communicationController.getCommunicationResults);

// Invitation routes
app.post('/api/invitations/send', authenticateToken, requireRecruiter, invitationController.sendInvitation);

// Schedule routes
app.post('/api/schedules', authenticateToken, requireRecruiter, scheduleController.scheduleInterview);
app.put('/api/schedules/:id', authenticateToken, requireRecruiter, scheduleController.rescheduleInterview);
app.delete('/api/schedules/:id', authenticateToken, requireRecruiter, scheduleController.cancelInterview);
app.get('/api/schedules', authenticateToken, requireRecruiter, scheduleController.getSchedules);
app.get('/api/schedules/my-schedule', authenticateToken, scheduleController.getCandidateSchedule);

// Pipeline routes
app.put('/api/pipeline/:candidateId/stage', authenticateToken, requireRecruiter, pipelineController.updateCandidateStage);
app.get('/api/pipeline/overview', authenticateToken, requireRecruiter, pipelineController.getPipelineOverview);
app.get('/api/pipeline/:candidateId', authenticateToken, pipelineController.getCandidatePipeline);
// BCG applicants route
app.get('/api/candidates/bcg', authenticateToken, requireRecruiter, bcgController.getBcgApplicants);

// Directory Candidates (UI Persistence)
app.get('/api/candidates/directory', authenticateToken, requireRecruiter, async (req, res) => {
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;

    // Fetch all directory records for company ordered newest first
    const rawDirectory = await db.directoryCandidate.findMany({
      where: companyId ? { companyId } : {},
      orderBy: { createdAt: 'desc' }
    });

    // --- Gather all unique candidate emails for batch query ---
    const emails = rawDirectory.map(item => (item.email || '').toLowerCase().trim()).filter(Boolean);
    const emailToMaxScore = {};

    if (emails.length > 0) {
      try {
        const apps = await db.jobApplication.findMany({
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
      } catch (e) {
        console.error('[DIRECTORY] Batch score lookup failed:', e);
      }
    }

    // --- Enrich with best matchScore from JobApplications ---
    const enriched = rawDirectory.map(item => {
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

    res.json({
      shortlisted,
      notShortlisted
    });
  } catch (error) {
    console.error('Error fetching directory candidates:', error);
    res.status(500).json({ message: 'Error fetching directory candidates' });
  }
});


app.post('/api/candidates/directory', authenticateToken, requireRecruiter, async (req, res) => {
  try {
    const payload = Array.isArray(req.body) ? req.body : [req.body];
    const db = await getDb();
    const companyId = req.user?.companyId || null;
    const createItems = payload.map(item => ({
      name: item.name || item.fullName || 'Unnamed Candidate',
      email: item.email || null,
      role: item.role || item.position || null,
      companyId,
      source: item
    }));

    await db.directoryCandidate.createMany({ data: createItems });
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving directory candidates:', error);
    res.status(500).json({ message: 'Error saving directory candidates' });
  }
});

// Notification routes
app.get('/api/notifications', authenticateToken, async (req, res) => {
  const notifications = await notificationService.getNotificationsForUser(req.user.id);
  res.json(notifications);
});
app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  const result = await notificationService.markNotificationAsRead(req.params.id);
  res.json(result);
});

// Email logs
app.get('/api/emails/logs', authenticateToken, requireRecruiter, async (req, res) => {
  const { getDb } = await import('./db.js');
  const db = await getDb();
  const companyId = req.user?.companyId;
  const logs = await db.emailLog.findMany({
    where: companyId ? { companyId } : {},
    orderBy: { createdAt: 'desc' }
  });
  res.json(logs);
});

// Test email dispatch
app.post('/api/test-email', authenticateToken, requireRecruiter, async (req, res) => {
  const { to, subject, body } = req.body;
  if (!to) {
    return res.status(400).json({ message: 'Recipient email "to" is required.' });
  }
  try {
    const { sendEmail } = await import('./services/emailService.js');
    const result = await sendEmail(0, to, subject || 'TalentAI Deliverability Test', body || '<p>This is a test email from TalentAI.</p>', 'test');
    if (result.success) {
      return res.json({ message: 'Test email dispatched successfully', result });
    } else {
      return res.status(500).json({ message: 'Test email delivery failed', error: result.error });
    }
  } catch (error) {
    console.error('Error in test-email:', error);
    res.status(500).json({ message: 'Internal server error during test email.', error: error.message });
  }
});

// Resend email log manually
app.post('/api/emails/logs/:id/resend', authenticateToken, requireRecruiter, async (req, res) => {
  try {
    const { getDb } = await import('./db.js');
    const db = await getDb();
    const logId = req.params.id;
    const logs = await db.all('SELECT * FROM email_logs');
    const log = logs.find(l => l.id === logId);
    if (!log) {
      return res.status(404).json({ message: 'Email log not found' });
    }
    
    await db.run(
      'UPDATE email_logs SET retry_count = 0, next_retry_at = NULL, status = ? WHERE id = ?',
      ['pending', logId]
    );

    const result = await executeEmailSend(logId, log.recipient_email || log.recipientEmail, log.subject, log.body);
    if (result.success) {
      return res.json({ message: 'Email resent successfully', result });
    } else {
      return res.status(500).json({ message: 'Failed to resend email', error: result.error });
    }
  } catch (error) {
    console.error('Error resending email:', error);
    res.status(500).json({ message: 'Internal server error during resend.' });
  }
});

// Webhook status updates from Resend
app.post('/api/emails/webhook', async (req, res) => {
  const event = req.body;
  console.log('[EMAIL_WEBHOOK] Received webhook event:', JSON.stringify(event));

  const eventType = event.type;
  const resendEmailId = event.data?.email_id;

  if (!resendEmailId) {
    return res.status(400).json({ message: 'Missing email_id in webhook data' });
  }

  try {
    const { getDb } = await import('./db.js');
    const db = await getDb();
    
    const logs = await db.all('SELECT * FROM email_logs');
    const log = logs.find(l => l.provider_message_id === resendEmailId);

    if (!log) {
      console.log(`[EMAIL_WEBHOOK] No log found for provider_message_id: ${resendEmailId}`);
      return res.status(200).json({ message: 'Webhook received, but no matching log found.' });
    }

    let status = log.status;
    let deliveredAt = log.delivered_at;
    let errorMessage = log.error_message;

    if (eventType === 'email.delivered') {
      status = 'delivered';
      deliveredAt = new Date().toISOString();
    } else if (eventType === 'email.bounced') {
      status = 'bounced';
      errorMessage = 'Email bounced';
    } else if (eventType === 'email.complained') {
      status = 'bounced';
      errorMessage = 'Email complained (spam)';
    } else if (eventType === 'email.opened') {
      status = 'opened';
    }

    await db.run(
      'UPDATE email_logs SET status = ?, delivered_at = ?, error_message = ? WHERE id = ?',
      [status, deliveredAt, errorMessage, log.id]
    );

    console.log(`[EMAIL_WEBHOOK] Updated email ID ${log.id} status to: ${status}`);
    return res.json({ message: 'Webhook processed successfully' });
  } catch (error) {
    console.error('[EMAIL_WEBHOOK] Error processing webhook:', error);
    return res.status(500).json({ message: 'Internal server error processing webhook.' });
  }
});

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  return res.status(500).json({ message: 'Something went wrong. Please try again later.' });
});

// Initialize database then start server
initDb().then(() => {
  // Start the background email retry loop worker
  startEmailRetryWorker();

  app.listen(PORT, () => {
    console.log(`Express server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
});

export default app; // For testing
