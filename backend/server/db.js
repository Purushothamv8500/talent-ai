import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { syncAllExisting } from './services/dbSyncService.js';

const DATABASE_URL = process.env['DATABASE_URL'];

if (!DATABASE_URL) {
  throw new Error('Missing DATABASE_URL environment variable for Prisma adapter.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(DATABASE_URL),
});

function buildPrismaQuery(query, params = []) {
  const safeParams = Array.isArray(params) ? params : [params];
  const parts = query.split('?');
  const strings = [];
  const values = [];

  for (let index = 0; index < safeParams.length; index += 1) {
    strings.push(parts[index] ?? '');
    values.push(safeParams[index]);
  }

  strings.push(parts[safeParams.length] ?? '');
  return Prisma.sql(strings, ...values);
}

const db = {
  company: prisma.company,
  user: prisma.user,
  job: prisma.job,
  jobApplication: prisma.jobApplication,
  application: prisma.application,
  resume: prisma.resume,
  interviewReport: prisma.interviewReport,
  notification: prisma.notification,
  refreshToken: prisma.refreshToken,
  directoryCandidate: prisma.directoryCandidate,
  assessment: prisma.assessment,
  technicalResult: prisma.technicalResult,
  codingResult: prisma.codingResult,
  communicationResult: prisma.communicationResult,
  interviewSchedule: prisma.interviewSchedule,
  emailLog: prisma.emailLog,
  questionCategory: prisma.questionCategory,
  communicationQuestion: prisma.communicationQuestion,
  technicalQuestion: prisma.technicalQuestion,
  codingQuestion: prisma.codingQuestion,
  codingTestCase: prisma.codingTestCase,
  assessmentQuestionMapping: prisma.assessmentQuestionMapping,
  candidateAssignedQuestion: prisma.candidateAssignedQuestion,
  assessmentAttempt: prisma.assessmentAttempt,
  teamInvitation: prisma.teamInvitation,
  auditLog: prisma.auditLog,
  platformSettings: prisma.platformSettings,

  async get(query, params = []) {
    const result = await prisma.$queryRaw(buildPrismaQuery(query, params));
    return Array.isArray(result) && result.length > 0 ? result[0] : null;
  },

  async all(query, params = []) {
    return prisma.$queryRaw(buildPrismaQuery(query, params));
  },

  async run(query, params = []) {
    return prisma.$executeRaw(buildPrismaQuery(query, params));
  },

  async exec(query, params = []) {
    return this.run(query, params);
  },
};

async function seedDefaultData() {
  const recruiterEmail = 'recruiter@vaultsphere.ai';
  const candidateEmail = 'candidate@talentai.com';

  const seededCompany = await prisma.company.findUnique({ where: { slug: 'vaultsphereai' } });
  const seededRecruiter = await prisma.user.findUnique({ where: { email: recruiterEmail } });
  if (seededCompany && seededRecruiter) {
    if (seededCompany.name !== 'VaultSphereAI' || seededCompany.primaryColor === '#10b981' || seededCompany.primaryColor === '#2563eb') {
      await prisma.company.update({
        where: { id: seededCompany.id },
        data: {
          name: 'VaultSphereAI',
          primaryColor: '#38bdf8',
          brandColor: '#38bdf8'
        }
      });
      seededCompany.name = 'VaultSphereAI';
    }
    if (seededRecruiter.companyId !== seededCompany.id) {
      await prisma.user.update({
        where: { id: seededRecruiter.id },
        data: { companyId: seededCompany.id }
      });
      seededRecruiter.companyId = seededCompany.id;
    }
    await prisma.job.updateMany({
      where: { recruiterId: seededRecruiter.id },
      data: { companyId: seededCompany.id, company: 'VaultSphereAI' }
    });
    return;
  }

  // Ensure VaultSphereAI company exists
  const defaultCompany = await prisma.company.upsert({
    where: { slug: 'vaultsphereai' },
    update: {
      name: 'VaultSphereAI',
      description: 'VaultSphereAI is a pioneering artificial intelligence research and deployment company. Our mission is to ensure that artificial general intelligence benefits all of humanity by building safe, helpful, and multimodal AI solutions.',
      website: 'https://vaultsphere.ai',
      logo: '/uploads/vaultsphere-logo.png',
      banner: '/uploads/vaultsphere-banner.png',
      industry: 'Artificial Intelligence',
      companySize: '51-200',
      address: 'Bangalore, Ecospace Tech Park',
      email: 'careers@synapse.ai',
      phone: '+919676814589',
      brandColor: '#38bdf8',
      primaryColor: '#38bdf8',
      secondaryColor: '#0f172a',
      status: 'active',
      socialLinks: {
        twitter: 'https://twitter.com/vaultsphereai',
        linkedin: 'https://linkedin.com/company/vaultsphereai',
        github: 'https://github.com/vaultsphereai'
      }
    },
    create: {
      name: 'VaultSphereAI',
      slug: 'vaultsphereai',
      description: 'VaultSphereAI is a pioneering artificial intelligence research and deployment company. Our mission is to ensure that artificial general intelligence benefits all of humanity by building safe, helpful, and multimodal AI solutions.',
      website: 'https://vaultsphere.ai',
      logo: '/uploads/vaultsphere-logo.png',
      banner: '/uploads/vaultsphere-banner.png',
      industry: 'Artificial Intelligence',
      companySize: '51-200',
      address: 'Bangalore, Ecospace Tech Park',
      email: 'careers@synapse.ai',
      phone: '+919676814589',
      brandColor: '#38bdf8',
      primaryColor: '#38bdf8',
      secondaryColor: '#0f172a',
      status: 'active',
      socialLinks: {
        twitter: 'https://twitter.com/vaultsphereai',
        linkedin: 'https://linkedin.com/company/vaultsphereai',
        github: 'https://github.com/vaultsphereai'
      }
    }
  });

  let recruiter = await prisma.user.findUnique({ where: { email: recruiterEmail } });
  if (!recruiter) {
    recruiter = await prisma.user.create({
      data: {
        name: 'Jane VaultSphere',
        email: recruiterEmail,
        passwordHash: await bcrypt.hash('Recruiter@123', 12),
        role: 'recruiter',
        emailVerified: true,
        status: 'active',
        company: 'VaultSphereAI',
        companyId: defaultCompany.id,
        companyRole: 'owner'
      }
    });
  } else {
    await prisma.user.update({
      where: { email: recruiterEmail },
      data: {
        name: 'Jane VaultSphere',
        role: 'recruiter',
        emailVerified: true,
        status: 'active',
        failedLoginAttempts: 0,
        lockUntil: null,
        company: 'VaultSphereAI',
        companyId: defaultCompany.id,
        companyRole: 'owner'
      }
    });
  }

  // Database Cleanup Routine: Remove all other recruiters
  const recruitersToDelete = await prisma.user.findMany({
    where: {
      role: 'recruiter',
      email: { not: recruiterEmail }
    },
    select: { id: true, email: true }
  });

  if (recruitersToDelete.length > 0) {
    const recruiterIds = recruitersToDelete.map(r => r.id);
    const recruiterEmails = recruitersToDelete.map(r => r.email).filter(Boolean);

    if (process.env.DEBUG === 'true') {
      console.log(`Cleaning up legacy recruiters: ${recruiterEmails.join(', ')}`);
    }

    // Reassign jobs to the single recruiter@synapse.ai user
    await prisma.job.updateMany({
      where: { recruiterId: { in: recruiterIds } },
      data: { recruiterId: recruiter.id, companyId: defaultCompany.id }
    });

    // Reassign assessments
    await prisma.assessment.updateMany({
      where: { createdBy: { in: recruiterIds } },
      data: { createdBy: recruiter.id, companyId: defaultCompany.id }
    });

    // Delete related entity records to satisfy foreign key constraints
    await prisma.teamInvitation.deleteMany({
      where: {
        OR: [
          { invitedBy: { in: recruiterIds } },
          { email: { in: recruiterEmails } }
        ]
      }
    });

    await prisma.auditLog.deleteMany({
      where: { userId: { in: recruiterIds } }
    });

    await prisma.notification.deleteMany({
      where: { userId: { in: recruiterIds } }
    });

    await prisma.refreshToken.deleteMany({
      where: { userId: { in: recruiterIds } }
    });

    // Finally delete the recruiter users themselves
    await prisma.user.deleteMany({
      where: { id: { in: recruiterIds } }
    });
  }

  let candidate = await prisma.user.findUnique({ where: { email: candidateEmail } });
  if (!candidate) {
    await prisma.user.create({
      data: {
        name: 'Bob Candidate',
        email: candidateEmail,
        passwordHash: await bcrypt.hash('candidate123', 12),
        role: 'candidate',
        emailVerified: true,
        status: 'active'
      }
    });
  } else {
    await prisma.user.update({
      where: { email: candidateEmail },
      data: {
        name: 'Bob Candidate',
        role: 'candidate',
        emailVerified: true,
        status: 'active'
      }
    });
  }

  const jobsCount = await prisma.job.count();

  if (jobsCount === 0) {
    console.log('Creating default jobs...');

    await prisma.job.createMany({
      data: [
        {
          title: 'Senior Frontend Architect',
          company: 'VaultSphereAI',
          companyId: defaultCompany.id,
          location: 'Remote',
          type: 'Full-time',
          experience: 'Lead/Manager',
          salary: '$130k - $150k',
          department: 'Engineering',
          description:
            'Own frontend architecture, performance, and design system for our core recruitment platform.',
          responsibilities: [
            'Establish technical guidelines for React applications.',
            'Optimize web performance and asset bundling.',
            'Mentor frontend engineers and design APIs alongside backend peers.'
          ],
          skills: [
            'React',
            'TypeScript',
            'Performance',
            'Design System',
            'Web Accessibility'
          ],
          recruiterId: recruiter.id,
          status: 'published'
        },
        {
          title: 'AI Research Engineer (LLMs)',
          company: 'VaultSphereAI',
          companyId: defaultCompany.id,
          location: 'Bangalore',
          type: 'Full-time',
          experience: 'Senior-level',
          salary: '$140k - $170k',
          department: 'Data Science',
          description:
            'Build and fine-tune large language models for recruitment intelligence and candidate evaluation.',
          responsibilities: [
            'Fine-tune open-source models on custom datasets.',
            'Design reliable RAG pipelines for semantic matching.',
            'Deploy low-latency inference endpoints on cloud GPUs.'
          ],
          skills: [
            'PyTorch',
            'Transformers',
            'NLP',
            'Python',
            'GPU Optimization'
          ],
          recruiterId: recruiter.id,
          status: 'published'
        },
        {
          title: 'Lead Product Designer',
          company: 'VaultSphereAI',
          companyId: defaultCompany.id,
          location: 'Visakhapatnam',
          type: 'Full-time',
          experience: 'Lead/Manager',
          salary: '$90k - $110k',
          department: 'Design',
          description:
            'Lead design cycles for enterprise SaaS recruitment tools with a strong focus on usability and experience.',
          responsibilities: [
            'Own product styling libraries and interface consistency.',
            'Convert complex recruiter pipelines into clear graphical interfaces.',
            'Run prototyping workflows and user validation tests.'
          ],
          skills: [
            'Figma',
            'UX Research',
            'Design Systems',
            'Prototyping'
          ],
          recruiterId: recruiter.id,
          status: 'published'
        },
        {
          title: 'Senior NLP Researcher',
          company: 'VaultSphereAI',
          companyId: defaultCompany.id,
          location: 'San Francisco, CA',
          type: 'Full-time',
          experience: 'Senior-level',
          salary: '$180k - $220k',
          department: 'Research',
          description: 'Join the team building our next-generation multimodal LLMs. You will conduct research at the intersection of reasoning, tool use, and long-context understanding.',
          responsibilities: [
            'Design and train large scale language and multimodal models.',
            'Author academic papers and present research at top-tier ML conferences.',
            'Collaborate with engineering teams to integrate model breakthroughs into production systems.'
          ],
          skills: ['PyTorch', 'Transformers', 'LLM Pretraining', 'Reinforcement Learning', 'NLP'],
          recruiterId: recruiter.id,
          status: 'published'
        },
        {
          title: 'Full Stack AI Engineer',
          company: 'VaultSphereAI',
          companyId: defaultCompany.id,
          location: 'Remote (US/Canada)',
          type: 'Full-time',
          experience: 'Mid-Senior',
          salary: '$140k - $170k',
          department: 'Engineering',
          description: 'Help build user interfaces and API platforms that make artificial intelligence accessible. You will own client-facing features and integrate back-end model pipelines.',
          responsibilities: [
            'Develop highly responsive React components and complex application flows.',
            'Implement secure, low-latency Node.js API endpoints.',
            'Optimize frontend rendering and streaming responses from LLMs.'
          ],
          skills: ['React', 'TypeScript', 'Node.js', 'Next.js', 'PostgreSQL'],
          recruiterId: recruiter.id,
          status: 'published'
        }
      ]
    });

    console.log('Default jobs inserted successfully.');
  }

  // Phase 1: Backfill companyId on existing jobs to the default company
  await prisma.job.updateMany({
    where: {
      recruiterId: recruiter.id
    },
    data: {
      companyId: defaultCompany.id,
      company: defaultCompany.name
    }
  });

  // Phase 5: Seed default platform settings
  await prisma.platformSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      general: {
        siteName: 'TalentAI',
        supportEmail: 'support@talentai.com',
        siteUrl: 'http://localhost:5173'
      },
      smtp: {
        host: 'smtp.gmail.com',
        port: 587,
        user: 'purushothamv8500@gmail.com',
        from: 'Talent AI <purushothamv8500@gmail.com>'
      },
      aiConfig: {
        provider: 'openai',
        model: 'gpt-4o',
        temperature: 0.3
      },
      storageConfig: {
        provider: 'local',
        bucketName: 'uploads',
        maxFileSizeMb: 10
      },
      security: {
        mfaEnabled: false,
        passwordExpiryDays: 90,
        sessionTimeoutMinutes: 60
      },
      branding: {
        primaryColor: '#6366f1',
        logoUrl: ''
      },
      maintenanceMode: false,
      featureFlags: {
        aiScreening: true,
        interviews: true,
        assessments: true
      }
    }
  });
}

export async function initDb() {
  try {
    await prisma.$connect();
    if (process.env.NODE_ENV !== 'production') {
      await seedDefaultData();
    } else {
      console.log('[DB] Production environment detected. Skipping default data seeding and database cleanup routine.');
    }
    syncAllExisting().then(() => {
      if (process.env.DEBUG === 'true') {
        console.log('[SYNC] Initial database sync completed in background.');
      }
    }).catch(err => {
      console.error('[SYNC] Background database sync failed:', err);
    });
    if (process.env.DEBUG === 'true') {
      console.log('Prisma connected to PostgreSQL successfully.');
    }
  } catch (error) {
    console.error('Failed to initialize Prisma:', error);
    throw error;
  }
}

export async function getDb() {
  return db;
}

export { prisma };