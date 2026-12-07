import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../server/index.js';
import { initDb, getDb } from '../server/db.js';


describe('TalentAI Backend API Integration Tests', () => {
  let recruiterToken = '';
  let candidateToken = '';
  let jobId = null;

  beforeAll(async () => {
    // Ensure database is initialized before running tests
    await initDb();
  });

  // 1. AUTHENTICATION & AUTHORIZATION TESTS
  describe('Authentication & Protected Routes', () => {
    it('should login default recruiter successfully', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'recruiter@vaultsphere.ai',
          password: 'Recruiter@123'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.role).toBe('recruiter');
      recruiterToken = res.body.token;
    });

    it('should login default candidate successfully', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'candidate@talentai.com',
          password: 'candidate123'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.role).toBe('candidate');
      candidateToken = res.body.token;
    });

    it('should fail registration with missing fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newuser@synapse.ai'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('All fields are required');
    });

    it('should reject access to protected me route without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.message).toContain('Session expired');
    });
  });

  // 2. JOB CREATION & VALIDATIONS
  describe('Job Module Actions & Authorizations', () => {
    it('should fail job creation with missing mandatory fields', async () => {
      const res = await request(app)
        .post('/api/jobs')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          title: 'Unfinished Listing'
          // missing company, location, type, experience, skills, description, salary
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Validation failed');
      expect(res.body.missingFields).toContain('Company Name');
    });

    it('should prevent candidate account from posting a job', async () => {
      const res = await request(app)
        .post('/api/jobs')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          title: 'Intruder job',
          company: 'HackerCorp',
          location: 'Remote',
          type: 'Full-time',
          experience: 'Senior-level',
          skills: 'Java, Spring',
          description: 'Hacked description',
          salary: '$100k'
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toContain("don't have permission");
    });

    it('should create new job post successfully with valid recruiter', async () => {
      const res = await request(app)
        .post('/api/jobs')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          title: 'Staff QA Engineer',
          company: 'VaultSphereAI',
          location: 'Remote',
          type: 'Full-time',
          experience: 'Senior-level',
          skills: 'Selenium, Cypress, JS',
          description: 'Looking for a Senior QA to establish our end-to-end automation pipelines.',
          salary: '$120,000 - $140,000',
          responsibilities: 'Build Cypress suites\nCoordinate regression tests',
          department: 'Engineering'
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('job');
      expect(res.body.job).toHaveProperty('id');
      expect(res.body.job.title).toBe('Staff QA Engineer');
      jobId = res.body.job.id;
    });

    it('should display newly created job in listings', async () => {
      const res = await request(app)
        .get('/api/jobs')
        .set('Authorization', `Bearer ${recruiterToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      const createdJob = res.body.data.find(j => j.id === jobId);
      expect(createdJob).toBeDefined();
      expect(createdJob.title).toBe('Staff QA Engineer');
    });
  });

  // 3. RESUME UPLOAD VALIDATIONS & BYPASS BLOCKS
  describe('Resume Analyzer Constraints', () => {
    it('should block resume analysis if no file is uploaded', async () => {
      const res = await request(app)
        .post('/api/resumes/analyze')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          jobTitle: 'Developer'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Please upload a resume');
    });

    it('should reject unsupported file formats', async () => {
      const res = await request(app)
        .post('/api/resumes/analyze')
        .set('Authorization', `Bearer ${candidateToken}`)
        .attach('resume', Buffer.from('fake data'), 'resume.png');

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Unsupported file format');
    });

    it('should analyze a valid resume and return ATS eligibility and simulated email details', async () => {
      const res = await request(app)
        .post('/api/resumes/analyze')
        .set('Authorization', `Bearer ${candidateToken}`)
        .field('jobId', jobId)
        .attach('resume', Buffer.from('This candidate has experience with React and Node.js.'), 'resume.pdf');

      expect(res.status).toBe(200);
      expect(res.body.atsScore).toBeDefined();
      expect(res.body.eligibilityStatus).toBeDefined();
      expect(res.body.simulatedEmail).toBeDefined();
      expect(res.body.matchedCount).toBeDefined();
      expect(res.body.totalCount).toBeDefined();
    });
  });

  // 4. INTERVIEW COMPLETION & REPORT GENERATIONS
  describe('AI Mock Interview Metrics', () => {
    it('should fail interview report if questions or answers are missing', async () => {
      const res = await request(app)
        .post('/api/interviews/report')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          communicationScore: 90
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Questions and answers are required');
    });

    it('should save interview scorecard report successfully', async () => {
      const res = await request(app)
        .post('/api/interviews/report')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          jobId,
          questions: ['Explain state vs props?'],
          answers: ['State is mutable component data.'],
          communicationScore: 88,
          technicalScore: 84,
          confidenceScore: 90,
          behavioralAssessment: 'Fluid pacing and professional articulation.',
          overallRecommendation: 'Qualified backend hire.'
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('report');
      expect(res.body.report.communicationScore).toBe(85);
    });

    it('should allow recruiters to fetch assessments reports', async () => {
      const res = await request(app)
        .get('/api/interviews/assessments')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('should forbid candidates from accessing assessments reports', async () => {
      const res = await request(app)
        .get('/api/interviews/assessments')
        .set('Authorization', `Bearer ${candidateToken}`);

      expect(res.status).toBe(403);
    });
  });

  // 5. JOB DELETION & ACCESS CONTROLS
  describe('Job Deletion Rules', () => {
    it('should prevent candidate account from deleting a job post', async () => {
      const res = await request(app)
        .delete(`/api/jobs/${jobId}`)
        .set('Authorization', `Bearer ${candidateToken}`);

      expect(res.status).toBe(403);
    });

    it('should allow recruiter to delete a job post they created', async () => {
      const res = await request(app)
        .delete(`/api/jobs/${jobId}`)
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('Job deleted successfully');
    });

    it('should remove deleted job from active listings', async () => {
      const res = await request(app)
        .get('/api/jobs')
        .set('Authorization', `Bearer ${recruiterToken}`);
      expect(res.status).toBe(200);
      const found = res.body.data.find(j => j.id === jobId);
      expect(found).toBeUndefined();
    });
  });

  // 6. PUBLIC COMPANY CAREERS APIS
  describe('Public Company Careers APIs', () => {
    it('should fetch public company profile successfully', async () => {
      const res = await request(app).get('/api/companies/vaultsphereai');
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('VaultSphereAI');
      expect(res.body.slug).toBe('vaultsphereai');
      expect(res.body.status).toBe('active');
    });

    it('should return 404 for invalid company slug', async () => {
      const res = await request(app).get('/api/companies/invalid-slug');
      expect(res.status).toBe(404);
    });

    it('should fetch public jobs list for company successfully', async () => {
      const res = await request(app).get('/api/companies/vaultsphereai/jobs');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('meta');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should fetch public company job details successfully', async () => {
      const listRes = await request(app).get('/api/companies/vaultsphereai/jobs');
      expect(listRes.status).toBe(200);
      const jobs = listRes.body.data;
      if (jobs.length > 0) {
        const firstJob = jobs[0];
        const res = await request(app).get(`/api/companies/vaultsphereai/jobs/${firstJob.id}`);
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(firstJob.id);
        expect(res.body.companyRef.slug).toBe('vaultsphereai');
        expect(res.body.companyRef.name).toBe('VaultSphereAI');
      }
    });

    it('should return 404 for invalid job id under company', async () => {
      const res = await request(app).get('/api/companies/vaultsphereai/jobs/non-existent-id');
      expect(res.status).toBe(404);
    });
  });

  // 7. COMPANY BRANDING & MANAGEMENT APIS
  describe('Company Branding & Management APIs', () => {
    let regularRecruiterToken = '';

    it('should login regular recruiter successfully', async () => {
      const db = await getDb();
      const defaultCompany = await db.company.findUnique({ where: { slug: 'vaultsphereai' } });
      const email = 'regular-recruiter@synapse.ai';
      const passwordHash = await bcrypt.hash('recruiter123', 12);

      await db.user.upsert({
        where: { email },
        update: {
          role: 'recruiter',
          companyId: defaultCompany.id,
          companyRole: 'recruiter',
          emailVerified: true,
          status: 'active'
        },
        create: {
          name: 'Regular Recruiter',
          email,
          passwordHash,
          role: 'recruiter',
          companyId: defaultCompany.id,
          companyRole: 'recruiter',
          emailVerified: true,
          status: 'active'
        }
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email,
          password: 'recruiter123'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      regularRecruiterToken = res.body.token;
    });

    it('should fetch company profile successfully', async () => {
      const res = await request(app)
        .get('/api/company/profile')
        .set('Authorization', `Bearer ${recruiterToken}`);
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('VaultSphereAI');
    });

    it('should update company profile successfully as owner', async () => {
      const res = await request(app)
        .put('/api/company/profile')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          name: 'VaultSphereAI Updated',
          website: 'https://new-synapse.ai',
          email: 'info@new-synapse.ai',
          primaryColor: '#00ff00',
          secondaryColor: '#000000',
          socialLinks: { linkedin: 'https://linkedin.com/company/synapseai' }
        });
      expect(res.status).toBe(200);
      expect(res.body.company.name).toBe('VaultSphereAI Updated');
      expect(res.body.company.primaryColor).toBe('#00ff00');
      expect(res.body.company.brandColor).toBe('#00ff00'); // synced brandColor

      // Cleanup: restore company name to ensure subsequent tests and repeated test runs pass cleanly
      await request(app)
        .put('/api/company/profile')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          name: 'VaultSphereAI',
          primaryColor: '#38bdf8',
          secondaryColor: '#1f2937'
        });
    });

    it('should fail profile update with invalid email format', async () => {
      const res = await request(app)
        .put('/api/company/profile')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          email: 'invalid-email'
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid Contact Email');
    });

    it('should fail profile update with invalid website URL', async () => {
      const res = await request(app)
        .put('/api/company/profile')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          website: 'not-a-valid-url'
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid Website URL');
    });

    it('should forbid profile updates for a recruiter without owner/admin role', async () => {
      const res = await request(app)
        .put('/api/company/profile')
        .set('Authorization', `Bearer ${regularRecruiterToken}`)
        .send({
          name: 'Hack Company Name'
        });
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Only Company Admins or Owners can modify company details');
    });

    it('should upload company logo successfully as owner', async () => {
      const res = await request(app)
        .post('/api/company/logo')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .attach('logo', Buffer.from('fake-logo-data'), { filename: 'logo.png', contentType: 'image/png' });
      expect(res.status).toBe(200);
      expect(res.body.logo).toContain('/uploads/');
    });

    it('should upload company banner successfully as owner', async () => {
      const res = await request(app)
        .post('/api/company/banner')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .attach('banner', Buffer.from('fake-banner-data'), { filename: 'banner.jpg', contentType: 'image/jpeg' });
      expect(res.status).toBe(200);
      expect(res.body.banner).toContain('/uploads/');
    });

    it('should forbid logo upload for regular recruiter', async () => {
      const res = await request(app)
        .post('/api/company/logo')
        .set('Authorization', `Bearer ${regularRecruiterToken}`)
        .attach('logo', Buffer.from('fake-logo-data'), { filename: 'logo.png', contentType: 'image/png' });
      expect(res.status).toBe(403);
    });

    it('should fail logo upload with invalid file format', async () => {
      const res = await request(app)
        .post('/api/company/logo')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .attach('logo', Buffer.from('fake-logo-data'), { filename: 'logo.txt', contentType: 'text/plain' });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid file type');
    });
  });

  // 8. COMPANY TEAM MANAGEMENT & RECRUITER INVITATIONS (Phase 4)
  describe('Company Team Management & Recruiter Invitations', () => {
    let inviteToken = '';
    let invitedUserToken = '';
    let invitedUserId = '';

    beforeAll(async () => {
      const db = await getDb();
      const user = await db.user.findUnique({
        where: { email: 'new-recruiter-test@synapse.ai' }
      });
      if (user) {
        await db.refreshToken.deleteMany({
          where: { userId: user.id }
        });
        await db.auditLog.deleteMany({
          where: { userId: user.id }
        });
      }
      await db.teamInvitation.deleteMany({
        where: { email: 'new-recruiter-test@synapse.ai' }
      });
      await db.user.deleteMany({
        where: { email: 'new-recruiter-test@synapse.ai' }
      });
    });

    it('should block recruiter self-invitation', async () => {
      const res = await request(app)
        .post('/api/company/team/invite')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          email: 'recruiter@vaultsphere.ai',
          name: 'Sarah Wilson',
          role: 'recruiter'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('You cannot invite yourself');
    });

    it('should allow owner/admin to invite a new recruiter', async () => {
      const res = await request(app)
        .post('/api/company/team/invite')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          email: 'new-recruiter-test@synapse.ai',
          name: 'New Recruiter Test',
          role: 'recruiter'
        });

      expect(res.status).toBe(201);
      expect(res.body.message).toContain('Invitation sent successfully');
      expect(res.body.invitation.email).toBe('new-recruiter-test@synapse.ai');
      expect(res.body.invitation.role).toBe('recruiter');
    });

    it('should block duplicate invitations to the same email', async () => {
      const res = await request(app)
        .post('/api/company/team/invite')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          email: 'new-recruiter-test@synapse.ai',
          name: 'New Recruiter Test Duplicate',
          role: 'admin'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('invitation is already pending');
    });

    it('should retrieve pending invitations', async () => {
      const res = await request(app)
        .get('/api/company/team/invitations')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      const invite = res.body.find(i => i.email === 'new-recruiter-test@synapse.ai');
      expect(invite).toBeDefined();
      
      // Save invite token from database using Prisma
      const db = await getDb();
      const dbInvite = await db.teamInvitation.findFirst({
        where: { email: 'new-recruiter-test@synapse.ai', status: 'pending' }
      });
      inviteToken = dbInvite.token;
    });

    it('should fetch invitation details by token', async () => {
      const res = await request(app)
        .get(`/api/company/team/invitations/${inviteToken}`);

      expect(res.status).toBe(200);
      expect(res.body.email).toBe('new-recruiter-test@synapse.ai');
      expect(res.body.accountExists).toBe(false);
    });

    it('should accept invitation and create a new recruiter account', async () => {
      const res = await request(app)
        .post(`/api/company/team/invitations/${inviteToken}/accept`)
        .send({
          name: 'New Recruiter Test User',
          password: 'Password123!'
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('Invitation accepted successfully');
      expect(res.body.user.email).toBe('new-recruiter-test@synapse.ai');
      expect(res.body.user.companyRole).toBe('recruiter');

      invitedUserId = res.body.user.id;
    });

    it('should login with the newly created recruiter account', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'new-recruiter-test@synapse.ai',
          password: 'Password123!'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      invitedUserToken = res.body.token;
    });

    it('should fail log in if user status is set to deactivated', async () => {
      // Deactivate user as Owner
      const deactRes = await request(app)
        .put(`/api/company/team/${invitedUserId}/status`)
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ status: 'deactivated' });

      expect(deactRes.status).toBe(200);

      // Attempt login
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'new-recruiter-test@synapse.ai',
          password: 'Password123!'
        });

      expect(loginRes.status).toBe(403);
      expect(loginRes.body.message).toContain('deactivated');
    });

    it('should allow log in again after user status is set to active', async () => {
      // Reactivate user as Owner
      const actRes = await request(app)
        .put(`/api/company/team/${invitedUserId}/status`)
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ status: 'active' });

      expect(actRes.status).toBe(200);

      // Attempt login
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'new-recruiter-test@synapse.ai',
          password: 'Password123!'
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body).toHaveProperty('token');
    });

    it('should block non-admin/non-owner from performing mutations', async () => {
      // Try inviting as the new regular recruiter
      const res = await request(app)
        .post('/api/company/team/invite')
        .set('Authorization', `Bearer ${invitedUserToken}`)
        .send({
          email: 'another-test@synapse.ai',
          name: 'Another',
          role: 'recruiter'
        });

      expect(res.status).toBe(403);
    });

    it('should allow Owner to promote user to Admin', async () => {
      const res = await request(app)
        .put(`/api/company/team/${invitedUserId}/role`)
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ role: 'admin' });

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('updated successfully');
    });

    it('should allow Owner to remove/dissociate recruiter from company', async () => {
      const res = await request(app)
        .delete(`/api/company/team/${invitedUserId}`)
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('removed successfully');

      // Verify they are dissociated
      const db = await getDb();
      const dbUser = await db.user.findUnique({ where: { id: invitedUserId } });
      expect(dbUser.companyId).toBeNull();
      expect(dbUser.companyRole).toBeNull();
    });
  });

  // 11. PUBLIC COMPANY WEBSITE & SITEMAP TESTS (Phase 5)
  describe('Public Company Website & Sitemap Endpoints', () => {
    it('should retrieve public company profile for vaultsphereai', async () => {
      const res = await request(app)
        .get('/api/public/company/vaultsphereai');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('slug', 'vaultsphereai');
      expect(res.body).toHaveProperty('name', 'VaultSphereAI');
      expect(res.body).toHaveProperty('primaryColor');
    });

    it('should retrieve published jobs for vaultsphereai', async () => {
      const res = await request(app)
        .get('/api/public/company/vaultsphereai/jobs');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].company).toBeDefined();
    });

    it('should retrieve details for a specific vaultsphereai job', async () => {
      const listRes = await request(app)
        .get('/api/public/company/vaultsphereai/jobs');
      const testJob = listRes.body.data[0];

      const detailRes = await request(app)
        .get(`/api/public/company/vaultsphereai/jobs/${testJob.id}`);

      expect(detailRes.status).toBe(200);
      expect(detailRes.body).toHaveProperty('id', testJob.id);
      expect(detailRes.body.title).toBe(testJob.title);
      expect(detailRes.body.companyRef.slug).toBe('vaultsphereai');
    });

    it('should generate a valid dynamic sitemap.xml', async () => {
      const res = await request(app)
        .get('/sitemap.xml');

      expect(res.status).toBe(200);
      expect(res.header['content-type']).toContain('application/xml');
      expect(res.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(res.text).toContain('<urlset');
      expect(res.text).toContain('/company/vaultsphereai');
      expect(res.text).toContain('/company/vaultsphereai/about');
      expect(res.text).toContain('/company/vaultsphereai/careers');
    });
  });
}, 20000);

