import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '../db.js';
import { screenResume, SHORTLIST_THRESHOLD } from '../services/screeningService.js';
import { syncRegistration } from '../services/dbSyncService.js';

/**
 * Simple resume text extractor - reads plain text from uploaded file
 * For PDF/DOCX we read as utf8 and strip binary chars for keyword matching
 */
function extractTextFromBuffer(filePath) {
  try {
    const buffer = fs.readFileSync(filePath);
    // Convert to string and strip non-printable characters
    const raw = buffer.toString('utf8');
    const cleaned = raw.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
    return cleaned.length > 100 ? cleaned : raw.toString('latin1').replace(/[^\x20-\x7E\n\r\t]/g, ' ');
  } catch (e) {
    console.warn('[CAREERS] Failed to extract resume text:', e.message);
    return '';
  }
}

// ─── PUBLIC ROUTES ───────────────────────────────────────────────────────────

/**
 * GET /api/careers/jobs
 * Public — returns only published jobs with filters
 */
export async function getPublicJobs(req, res) {
  try {
    const { page = 1, limit = 12, search, location, experience, type } = req.query;
    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));

    const db = await getDb();
    const filters = [{ status: 'published' }];

    if (search) {
      const q = search.trim();
      filters.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { company: { contains: q, mode: 'insensitive' } },
          { department: { contains: q, mode: 'insensitive' } },
          { location: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } }
        ]
      });
    }
    if (location) filters.push({ location: { contains: location.trim(), mode: 'insensitive' } });
    if (experience) filters.push({ experience: { contains: experience.trim(), mode: 'insensitive' } });
    if (type) filters.push({ type: { contains: type.trim(), mode: 'insensitive' } });

    const where = { AND: filters };
    const [jobs, total] = await Promise.all([
      db.job.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
        select: {
          id: true, title: true, company: true, location: true, type: true,
          experience: true, salary: true, department: true, skills: true,
          status: true, createdAt: true,
          recruiter: { select: { name: true, company: true } }
        }
      }),
      db.job.count({ where })
    ]);

    // Attach application count per job
    const jobIds = jobs.map(j => j.id);
    const appCounts = await db.jobApplication.groupBy({
      by: ['jobId'],
      where: { jobId: { in: jobIds } },
      _count: { id: true }
    });
    const countMap = Object.fromEntries(appCounts.map(a => [a.jobId, a._count.id]));
    const jobsWithCount = jobs.map(j => ({ ...j, applicationCount: countMap[j.id] || 0 }));

    return res.json({
      data: jobsWithCount,
      meta: { page: pageNumber, limit: pageSize, total, totalPages: Math.ceil(total / pageSize) }
    });
  } catch (error) {
    console.error('[CAREERS] Error fetching public jobs:', error);
    return res.status(500).json({ message: 'Failed to load jobs.' });
  }
}

/**
 * GET /api/careers/jobs/:id
 * Public — single job detail
 */
export async function getPublicJob(req, res) {
  try {
    const db = await getDb();
    const job = await db.job.findUnique({
      where: { id: req.params.id },
      include: { recruiter: { select: { name: true, company: true } } }
    });

    if (!job || job.status !== 'published') {
      return res.status(404).json({ message: 'Job not found or no longer active.' });
    }

    return res.json(job);
  } catch (error) {
    console.error('[CAREERS] Error fetching job:', error);
    return res.status(500).json({ message: 'Failed to load job details.' });
  }
}

/**
 * POST /api/careers/apply
 * Public — submit application with optional resume upload
 * Body: fullName, email, phone, linkedinUrl, jobId
 * File: resume (optional multipart)
 */
export async function submitApplication(req, res) {
  const { jobId: bodyJobId, fullName, email, phone, linkedinUrl } = req.body;
  const jobId = bodyJobId || req.params.jobId;

  if (!jobId || !fullName || !email) {
    return res.status(400).json({ message: 'Job ID, full name, and email are required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const db = await getDb();

    // Verify job is published
    const job = await db.job.findUnique({ where: { id: jobId } });
    if (!job || job.status !== 'published') {
      return res.status(404).json({ message: 'This position is no longer accepting applications.' });
    }

    // Check for duplicate application
    const existing = await db.jobApplication.findFirst({
      where: { jobId, email: normalizedEmail }
    });
    if (existing) {
      return res.status(409).json({ message: 'You have already applied for this position.' });
    }

    // Handle resume
    let resumeFilename = null;
    let resumePath = null;
    let resumeText = '';

    if (req.file) {
      resumeFilename = req.file.originalname;
      resumePath = req.file.path;
      resumeText = extractTextFromBuffer(resumePath);
    }

    // AI Screening
    const jobSkills = Array.isArray(job.skills) ? job.skills : [];
    const screening = await screenResume({
      resumeText,
      jobTitle: job.title,
      jobDescription: job.description,
      jobSkills
    });

    // Create job application record
    const application = await db.jobApplication.create({
      data: {
        jobId,
        companyId: job.companyId || null,
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || null,
        linkedinUrl: linkedinUrl?.trim() || null,
        resumeFilename,
        resumePath,
        resumeText: resumeText.substring(0, 5000),
        matchScore: screening.score,
        aiSummary: screening.summary,
        matchedSkills: screening.matchedSkills,
        missingSkills: screening.missingSkills,
        status: 'applied'
      }
    });

    // ── Immediately add to recruiter Candidates directory ──────────────────────
    // This ensures every applicant appears in the dashboard right away,
    // without waiting for a recruiter to manually shortlist them.
    try {
      const existingDir = await db.directoryCandidate.findFirst({
        where: {
          email: normalizedEmail,
          companyId: job.companyId || null
        }
      });
      if (!existingDir) {
        await db.directoryCandidate.create({
          data: {
            name: fullName.trim(),
            email: normalizedEmail,
            role: job.title,
            companyId: job.companyId || null,
            source: {
              source: 'portal',
              jobId: job.id,
              jobTitle: job.title,
              matchScore: screening.score,
              aiSummary: screening.summary,
              status: 'applied',
              phone: phone?.trim() || null,
              linkedinUrl: linkedinUrl?.trim() || null,
              resumeFilename,
              applicationId: application.id,
              appliedAt: application.appliedAt || new Date().toISOString()
            }
          }
        });
      } else {
        // Candidate already in directory from a prior application — update source with latest info
        await db.directoryCandidate.update({
          where: { id: existingDir.id },
          data: {
            role: job.title,
            source: {
              ...(typeof existingDir.source === 'object' && existingDir.source !== null ? existingDir.source : {}),
              source: 'portal',
              jobId: job.id,
              jobTitle: job.title,
              matchScore: screening.score,
              aiSummary: screening.summary,
              status: 'applied',
              phone: phone?.trim() || null,
              linkedinUrl: linkedinUrl?.trim() || null,
              resumeFilename,
              applicationId: application.id,
              appliedAt: application.appliedAt || new Date().toISOString()
            }
          }
        });
      }
    } catch (dirErr) {
      // Non-fatal: directory update failure does not block the application
      console.warn('[CAREERS] Failed to upsert DirectoryCandidate (non-fatal):', dirErr.message);
    }
    // ──────────────────────────────────────────────────────────────────────────

    let candidateCreated = false;
    let tempPassword = null;

    // Send application confirmation only
    try {
      const { sendApplicationConfirmation } = await import('../services/emailService.js');
      await sendApplicationConfirmation({ name: fullName.trim(), email: normalizedEmail }, job.title, job.companyId);
    } catch (emailErr) {
      console.warn('[CAREERS] Confirmation email failed (non-fatal):', emailErr.message);
    }

    return res.status(201).json({
      message: 'Application submitted successfully!',
      applicationId: application.id,
      candidateCreated
    });
  } catch (error) {
    console.error('[CAREERS] Error submitting application:', error);
    return res.status(500).json({ message: 'Failed to submit application. Please try again.' });
  }
}

// ─── RECRUITER ROUTES ─────────────────────────────────────────────────────────

/**
 * GET /api/recruiter/jobs
 * Recruiter-only — their jobs with application stats
 */
export async function getRecruiterJobs(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;
    const where = companyId ? { companyId } : { recruiterId: req.user.id };

    const jobs = await db.job.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { jobApplications: true } } }
    });

    return res.json(jobs.map(j => ({
      ...j,
      applicationCount: j._count.jobApplications
    })));
  } catch (error) {
    console.error('[CAREERS] Error fetching recruiter jobs:', error);
    return res.status(500).json({ message: 'Failed to load jobs.' });
  }
}

/**
 * PATCH /api/careers/jobs/:id/status
 * Recruiter-only — update job status (published | draft | closed)
 */
export async function updateJobStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!['published', 'draft', 'closed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status. Must be published, draft, or closed.' });
  }

  try {
    const db = await getDb();
    const job = await db.job.findUnique({ where: { id } });
    if (!job) return res.status(404).json({ message: 'Job not found.' });

    // Tenant isolation check
    if (req.user?.companyId) {
      if (job.companyId !== req.user.companyId) {
        return res.status(403).json({ message: 'Not authorized to update this job.' });
      }
    } else if (job.recruiterId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this job.' });
    }

    const updated = await db.job.update({ where: { id }, data: { status } });
    return res.json({ message: `Job status updated to "${status}"`, job: updated });
  } catch (error) {
    console.error('[CAREERS] Error updating job status:', error);
    return res.status(500).json({ message: 'Failed to update job status.' });
  }
}

/**
 * GET /api/careers/applications
 * Recruiter-only — all applications (optionally filtered by jobId)
 */
export async function getAllApplications(req, res) {
  const { jobId } = req.query;
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;
    const jobWhere = companyId ? { companyId } : { recruiterId: req.user.id };

    // Fetch only jobs belonging to this company/recruiter
    const allowedJobs = await db.job.findMany({
      where: jobWhere,
      select: { id: true }
    });
    const recruiterJobIds = allowedJobs.map(j => j.id);

    const where = { jobId: { in: recruiterJobIds } };
    if (jobId) {
      if (!recruiterJobIds.includes(jobId)) {
        return res.status(403).json({ message: 'Not authorized to view applications for this job.' });
      }
      where.jobId = jobId;
    }

    const applications = await db.jobApplication.findMany({
      where,
      orderBy: { appliedAt: 'desc' },
      include: { job: { select: { title: true, department: true, company: true } } }
    });

    return res.json(applications);
  } catch (error) {
    console.error('[CAREERS] Error fetching applications:', error);
    return res.status(500).json({ message: 'Failed to load applications.' });
  }
}

/**
 * PATCH /api/careers/applications/:id/status
 * Recruiter-only — manually shortlist or reject an application
 */
export async function updateApplicationStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!['shortlisted', 'rejected', 'pending', 'applied'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status.' });
  }

  try {
    const db = await getDb();
    const app = await db.jobApplication.findUnique({
      where: { id },
      include: { job: true }
    });
    if (!app) return res.status(404).json({ message: 'Application not found.' });

    // Tenant isolation check
    if (req.user?.companyId) {
      if (app.job.companyId !== req.user.companyId) {
        return res.status(403).json({ message: 'Not authorized.' });
      }
    } else if (app.job.recruiterId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    const updated = await db.jobApplication.update({ where: { id }, data: { status } });

    // If manually shortlisted and no candidate yet — create one
    if (status === 'shortlisted' && !app.candidateId) {
      try {
        let candidateUser = await db.user.findUnique({ where: { email: app.email } });
        let tempPassword = null;

        if (!candidateUser) {
          tempPassword = crypto.randomBytes(6).toString('hex');
          const passwordHash = await bcrypt.hash(tempPassword, 12);
          candidateUser = await db.user.create({
            data: {
              name: app.fullName,
              email: app.email,
              passwordHash,
              role: 'candidate',
              emailVerified: true,
              status: 'active',
              assessmentStatus: 'pending'
            }
          });
          await db.jobApplication.update({ where: { id }, data: { candidateId: candidateUser.id } });
        }

        // Sync candidate tables
        await syncRegistration(candidateUser.id);

        // Add to directory
        const existingDir = await db.directoryCandidate.findFirst({
          where: {
            email: app.email,
            companyId: app.job.companyId || null
          }
        });
        if (!existingDir) {
          await db.directoryCandidate.create({
            data: {
              name: app.fullName,
              email: app.email,
              role: app.job.title,
              companyId: app.job.companyId || null,
              source: {
                source: 'portal',
                jobId: app.jobId,
                jobTitle: app.job.title,
                matchScore: app.matchScore,
                aiSummary: app.aiSummary,
                appliedAt: app.appliedAt
              }
            }
          });
        }

        if (tempPassword) {
          try {
            const { sendShortlistNotification } = await import('../services/emailService.js');
            await sendShortlistNotification({ name: app.fullName, email: app.email }, app.job.title, tempPassword, app.job.companyId);
          } catch (emailErr) {
            console.warn('[CAREERS] Shortlist email failed:', emailErr.message);
          }
        }
      } catch (candidateErr) {
        console.error('[CAREERS] Candidate creation failed:', candidateErr.message);
      }
    }

    return res.json({ message: 'Application status updated.', application: updated });
  } catch (error) {
    console.error('[CAREERS] Error updating application status:', error);
    return res.status(500).json({ message: 'Failed to update application.' });
  }
}
