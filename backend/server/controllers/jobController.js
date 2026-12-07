import { getDb } from '../db.js';

export async function getJobs(req, res) {
  try {
    const { page = 1, limit = 12, search, location, department, experienceLevel, jobType } = req.query;
    const pageNumber = Number(page) || 1;
    const pageSize = Math.min(Math.max(Number(limit) || 12, 1), 100);

    const filters = [];

    // Tenant isolation filter
    const companyId = req.user?.companyId;
    if (companyId) {
      filters.push({ companyId: companyId });
    } else if (req.user?.id) {
      filters.push({ recruiterId: req.user.id });
    }

    if (search) {
      const queryString = search.trim();
      filters.push({
        OR: [
          { title: { contains: queryString, mode: 'insensitive' } },
          { company: { contains: queryString, mode: 'insensitive' } },
          { location: { contains: queryString, mode: 'insensitive' } },
          { department: { contains: queryString, mode: 'insensitive' } },
          { description: { contains: queryString, mode: 'insensitive' } }
        ]
      });
    }

    if (location) {
      filters.push({ location: { equals: location.trim(), mode: 'insensitive' } });
    }
    if (department) {
      filters.push({ department: { equals: department.trim(), mode: 'insensitive' } });
    }
    if (experienceLevel) {
      filters.push({ experience: { equals: experienceLevel.trim(), mode: 'insensitive' } });
    }
    if (jobType) {
      filters.push({ type: { equals: jobType.trim(), mode: 'insensitive' } });
    }

    const where = filters.length > 0 ? { AND: filters } : {};
    const db = await getDb();

    const [jobs, total] = await Promise.all([
      db.job.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
        include: { recruiter: { select: { id: true, name: true, company: true } } }
      }),
      db.job.count({ where })
    ]);

    return res.json({
      data: jobs,
      meta: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    return res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
}

export async function getJob(req, res) {
  try {
    const db = await getDb();
    const job = await db.job.findUnique({
      where: { id: req.params.id },
      include: { recruiter: { select: { id: true, name: true, company: true } } }
    });
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    // Tenant isolation check
    if (req.user?.companyId) {
      if (job.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to access this job." });
      }
    } else if (req.user?.id && job.recruiterId !== req.user.id) {
      return res.status(403).json({ message: "You don't have permission to access this job." });
    }

    return res.json(job);
  } catch (error) {
    console.error('Error fetching job:', error);
    return res.status(500).json({ message: 'Unable to retrieve job details.' });
  }
}

export async function createJob(req, res) {
  const {
    title,
    company,
    location,
    type,
    experience,
    skills,
    description,
    salary,
    responsibilities,
    department,
    status
  } = req.body;

  const missingFields = [];
  if (!title) missingFields.push('Job Title');
  if (!company) missingFields.push('Company Name');
  if (!location) missingFields.push('Location');
  if (!type) missingFields.push('Employment Type');
  if (!experience) missingFields.push('Experience Required');
  if (!skills) missingFields.push('Required Skills');
  if (!description) missingFields.push('Job Description');
  if (!salary) missingFields.push('Salary Range');

  if (missingFields.length > 0) {
    return res.status(400).json({
      message: 'Validation failed. Mandatory fields are missing.',
      missingFields
    });
  }

  const parsedSkills = Array.isArray(skills) ? skills : String(skills).split(',').map(s => s.trim()).filter(Boolean);
  const parsedResponsibilities = Array.isArray(responsibilities)
    ? responsibilities
    : String(responsibilities || '').split('\n').map(r => r.trim()).filter(Boolean);

  try {
    const db = await getDb();
    const job = await db.job.create({
      data: {
        title: title.trim(),
        company: company.trim(),
        companyId: req.user?.companyId || null,
        location: location.trim(),
        type: type.trim(),
        experience: experience.trim(),
        salary: salary.trim(),
        department: department?.trim() || 'Engineering',
        description: description.trim(),
        responsibilities: parsedResponsibilities,
        skills: parsedSkills,
        recruiterId: req.user.id,
        status: status?.trim() || 'published'
      }
    });

    return res.status(201).json({ message: 'Job posted successfully!', job });
  } catch (error) {
    console.error('Error creating job:', error);
    return res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
}

export async function updateJob(req, res) {
  const { id } = req.params;
  const {
    title,
    company,
    location,
    type,
    experience,
    salary,
    department,
    description,
    skills,
    responsibilities,
    status
  } = req.body;

  try {
    const db = await getDb();
    const existingJob = await db.job.findUnique({ where: { id } });
    if (!existingJob) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    // Tenant isolation check
    if (req.user?.companyId) {
      if (existingJob.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to update this job post." });
      }
    } else if (existingJob.recruiterId !== req.user.id) {
      return res.status(403).json({ message: "You don't have permission to update this job post." });
    }

    const parsedSkills = skills ? (Array.isArray(skills) ? skills : String(skills).split(',').map(s => s.trim()).filter(Boolean)) : existingJob.skills;
    const parsedResponsibilities = responsibilities ? (Array.isArray(responsibilities) ? responsibilities : String(responsibilities || '').split('\n').map(r => r.trim()).filter(Boolean)) : existingJob.responsibilities;

    const updatedJob = await db.job.update({
      where: { id },
      data: {
        title: title?.trim() ?? existingJob.title,
        company: company?.trim() ?? existingJob.company,
        location: location?.trim() ?? existingJob.location,
        type: type?.trim() ?? existingJob.type,
        experience: experience?.trim() ?? existingJob.experience,
        salary: salary?.trim() ?? existingJob.salary,
        department: department?.trim() ?? existingJob.department,
        description: description?.trim() ?? existingJob.description,
        skills: parsedSkills,
        responsibilities: parsedResponsibilities,
        status: status?.trim() ?? existingJob.status
      }
    });

    return res.json({ message: 'Job updated successfully!', job: updatedJob });
  } catch (error) {
    console.error('Error updating job:', error);
    return res.status(500).json({ message: 'Unable to update job at this time.' });
  }
}

export async function deleteJob(req, res) {
  const jobId = req.params.id;
  try {
    const db = await getDb();
    const job = await db.job.findUnique({ where: { id: jobId } });
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    // Tenant isolation check
    if (req.user?.companyId) {
      if (job.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to delete this job post." });
      }
    } else if (job.recruiterId !== req.user.id) {
      return res.status(403).json({ message: "You don't have permission to delete this job post." });
    }

    // Cascade delete/unlink relations to satisfy database foreign key constraints
    await db.jobApplication.deleteMany({ where: { jobId: jobId } });
    await db.application.deleteMany({ where: { jobId: jobId } });
    await db.resume.updateMany({ where: { jobId: jobId }, data: { jobId: null } });
    await db.interviewReport.updateMany({ where: { jobId: jobId }, data: { jobId: null } });

    await db.job.delete({ where: { id: jobId } });
    return res.json({ message: 'Job deleted successfully!', jobId });
  } catch (error) {
    console.error('Error deleting job:', error);
    return res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
}
