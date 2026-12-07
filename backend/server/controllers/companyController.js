import { getDb } from '../db.js';
import fs from 'fs';
import { saveImage } from '../services/uploadService.js';

/**
 * GET /api/company/me
 * Returns the authenticated recruiter's company profile.
 * Auth: JWT Protected (Recruiter Role)
 */
export async function getMyCompany(req, res) {
  try {
    if (!req.user?.companyId) {
      return res.status(404).json({ message: 'No company associated with your account.' });
    }

    const db = await getDb();
    const company = await db.company.findUnique({
      where: { id: req.user.companyId },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        website: true,
        logo: true,
        industry: true,
        companySize: true,
        address: true,
        email: true,
        phone: true,
        brandColor: true,
        status: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!company) {
      return res.status(404).json({ message: 'Company not found.' });
    }

    return res.json(company);
  } catch (error) {
    console.error('[COMPANY] Error fetching company:', error);
    return res.status(500).json({ message: 'Failed to load company profile.' });
  }
}

/**
 * PUT /api/company/me
 * Updates the authenticated recruiter's company profile.
 * Auth: JWT Protected (Recruiter Role)
 */
export async function updateMyCompany(req, res) {
  try {
    if (!req.user?.companyId) {
      return res.status(404).json({ message: 'No company associated with your account.' });
    }

    const {
      name,
      description,
      website,
      logo,
      industry,
      companySize,
      address,
      email,
      phone,
      brandColor
    } = req.body;

    const db = await getDb();

    // Verify company exists and user belongs to it
    const existing = await db.company.findUnique({ where: { id: req.user.companyId } });
    if (!existing) {
      return res.status(404).json({ message: 'Company not found.' });
    }

    // Build update data — only include fields that were actually sent
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim() || null;
    if (website !== undefined) updateData.website = website?.trim() || null;
    if (logo !== undefined) updateData.logo = logo?.trim() || null;
    if (industry !== undefined) updateData.industry = industry?.trim() || null;
    if (companySize !== undefined) updateData.companySize = companySize?.trim() || null;
    if (address !== undefined) updateData.address = address?.trim() || null;
    if (email !== undefined) updateData.email = email?.trim() || null;
    if (phone !== undefined) updateData.phone = phone?.trim() || null;
    if (brandColor !== undefined) updateData.brandColor = brandColor?.trim() || null;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'No fields to update.' });
    }

    const updated = await db.company.update({
      where: { id: req.user.companyId },
      data: updateData
    });

    return res.json({
      message: 'Company profile updated successfully.',
      company: updated
    });
  } catch (error) {
    console.error('[COMPANY] Error updating company:', error);
    return res.status(500).json({ message: 'Failed to update company profile.' });
  }
}

/**
 * GET /api/companies/:companySlug
 * Returns the public company profile.
 * Auth: Public
 */
export async function getPublicCompanyProfile(req, res) {
  try {
    const { companySlug } = req.params;
    const db = await getDb();
    const company = await db.company.findUnique({
      where: { slug: companySlug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        website: true,
        logo: true,
        industry: true,
        companySize: true,
        address: true,
        email: true,
        phone: true,
        brandColor: true,
        banner: true,
        socialLinks: true,
        primaryColor: true,
        secondaryColor: true,
        status: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!company || company.status !== 'active') {
      return res.status(404).json({ message: 'Company not found or inactive.' });
    }

    return res.json(company);
  } catch (error) {
    console.error('[COMPANY] Error fetching public company profile:', error);
    return res.status(500).json({ message: 'Failed to load company profile.' });
  }
}

/**
 * GET /api/companies/:companySlug/jobs
 * Returns published jobs belonging to the company.
 * Auth: Public
 */
export async function getPublicCompanyJobs(req, res) {
  try {
    const { companySlug } = req.params;
    const { page = 1, limit = 12, search, location, experience, type, department } = req.query;
    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));

    const db = await getDb();

    // Verify company exists
    const company = await db.company.findUnique({
      where: { slug: companySlug }
    });
    if (!company || company.status !== 'active') {
      return res.status(404).json({ message: 'Company not found.' });
    }

    const filters = [
      { status: 'published' },
      { companyId: company.id }
    ];

    if (search) {
      const q = search.trim();
      filters.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { department: { contains: q, mode: 'insensitive' } },
          { location: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } }
        ]
      });
    }

    if (location) filters.push({ location: { contains: location.trim(), mode: 'insensitive' } });
    if (experience) filters.push({ experience: { contains: experience.trim(), mode: 'insensitive' } });
    if (type) filters.push({ type: { contains: type.trim(), mode: 'insensitive' } });
    if (department) filters.push({ department: { contains: department.trim(), mode: 'insensitive' } });

    const where = { AND: filters };
    const [jobs, total] = await Promise.all([
      db.job.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          title: true,
          company: true,
          location: true,
          type: true,
          experience: true,
          salary: true,
          department: true,
          skills: true,
          status: true,
          createdAt: true,
          recruiter: { select: { name: true } }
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
    console.error('[COMPANY] Error fetching public company jobs:', error);
    return res.status(500).json({ message: 'Failed to load jobs.' });
  }
}

/**
 * GET /api/companies/:companySlug/jobs/:jobId
 * Returns public job details.
 * Auth: Public
 */
export async function getPublicCompanyJobDetails(req, res) {
  try {
    const { companySlug, jobId } = req.params;
    const db = await getDb();

    const job = await db.job.findUnique({
      where: { id: jobId },
      include: {
        recruiter: { select: { name: true } },
        companyRef: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            website: true,
            logo: true,
            brandColor: true,
            banner: true,
            socialLinks: true,
            primaryColor: true,
            secondaryColor: true
          }
        }
      }
    });

    if (!job || job.status !== 'published' || !job.companyRef || job.companyRef.slug !== companySlug) {
      return res.status(404).json({ message: 'Job not found or inactive.' });
    }

    return res.json(job);
  } catch (error) {
    console.error('[COMPANY] Error fetching public job details:', error);
    return res.status(500).json({ message: 'Failed to load job details.' });
  }
}


/**
 * GET /api/company/profile
 * Returns the authenticated recruiter's company profile.
 * Auth: JWT Protected (Recruiter Role)
 */
export async function getCompanyProfile(req, res) {
  try {
    if (!req.user?.companyId) {
      return res.status(404).json({ message: 'No company associated with your account.' });
    }

    const db = await getDb();
    const company = await db.company.findUnique({
      where: { id: req.user.companyId }
    });

    if (!company) {
      return res.status(404).json({ message: 'Company not found.' });
    }

    return res.json(company);
  } catch (error) {
    console.error('[COMPANY] Error fetching company profile:', error);
    return res.status(500).json({ message: 'Failed to load company profile.' });
  }
}

/**
 * PUT /api/company/profile
 * Updates the authenticated recruiter's company profile.
 * Requires Owner or Admin role.
 * Auth: JWT Protected (Recruiter Role + Company Admin/Owner check)
 */
export async function updateCompanyProfile(req, res) {
  try {
    if (!req.user?.companyId) {
      return res.status(404).json({ message: 'No company associated with your account.' });
    }

    // Role-based permission guard
    const companyRole = req.user.companyRole || 'recruiter';
    if (!['owner', 'admin'].includes(companyRole)) {
      return res.status(403).json({ message: 'Only Company Admins or Owners can modify company details.' });
    }

    const {
      name,
      description,
      website,
      industry,
      companySize,
      address,
      email,
      phone,
      socialLinks,
      primaryColor,
      secondaryColor
    } = req.body;

    const db = await getDb();

    // Verify company exists
    const existing = await db.company.findUnique({ where: { id: req.user.companyId } });
    if (!existing) {
      return res.status(404).json({ message: 'Company not found.' });
    }

    // Input Validation
    if (name !== undefined) {
      const trimmedName = name.trim();
      if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
        return res.status(400).json({ message: 'Company Name must be between 2 and 100 characters.' });
      }
    }

    if (website !== undefined && website !== null && website.trim() !== '') {
      const trimmedUrl = website.trim();
      const urlRegex = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/i;
      if (!urlRegex.test(trimmedUrl)) {
        return res.status(400).json({ message: 'Invalid Website URL format.' });
      }
    }

    if (email !== undefined && email !== null && email.trim() !== '') {
      const trimmedEmail = email.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        return res.status(400).json({ message: 'Invalid Contact Email address format.' });
      }
    }

    // Build update data
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim() || null;
    if (website !== undefined) updateData.website = website?.trim() || null;
    if (industry !== undefined) updateData.industry = industry?.trim() || null;
    if (companySize !== undefined) updateData.companySize = companySize?.trim() || null;
    if (address !== undefined) updateData.address = address?.trim() || null;
    if (email !== undefined) updateData.email = email?.trim() || null;
    if (phone !== undefined) updateData.phone = phone?.trim() || null;
    if (socialLinks !== undefined) updateData.socialLinks = socialLinks || null;
    if (primaryColor !== undefined) updateData.primaryColor = primaryColor?.trim() || null;
    if (secondaryColor !== undefined) updateData.secondaryColor = secondaryColor?.trim() || null;

    // Backward compatibility: sync primaryColor to brandColor
    if (primaryColor !== undefined) {
      updateData.brandColor = primaryColor.trim();
    }

    const updated = await db.company.update({
      where: { id: req.user.companyId },
      data: updateData
    });

    return res.json({
      message: 'Company profile updated successfully.',
      company: updated
    });
  } catch (error) {
    console.error('[COMPANY] Error updating company profile:', error);
    return res.status(500).json({ message: 'Failed to update company profile.' });
  }
}

/**
 * POST /api/company/logo
 * Uploads and updates the company logo.
 * Auth: JWT Protected (Recruiter Role + Owner/Admin check)
 */
export async function uploadLogo(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No logo image file provided.' });
    }

    if (!req.user?.companyId) {
      return res.status(404).json({ message: 'No company associated with your account.' });
    }

    // Role-based permission guard
    const companyRole = req.user.companyRole || 'recruiter';
    if (!['owner', 'admin'].includes(companyRole)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
      return res.status(403).json({ message: 'Only Company Admins or Owners can modify company details.' });
    }

    const db = await getDb();
    const relativeUrl = await saveImage(req.file, 'logo');

    // Update in database
    const updated = await db.company.update({
      where: { id: req.user.companyId },
      data: { logo: relativeUrl }
    });

    return res.json({
      message: 'Logo uploaded successfully.',
      logo: relativeUrl,
      company: updated
    });
  } catch (error) {
    console.error('[COMPANY] Error uploading logo:', error.message);
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    return res.status(400).json({ message: error.message || 'Failed to upload logo.' });
  }
}

/**
 * POST /api/company/banner
 * Uploads and updates the company banner.
 * Auth: JWT Protected (Recruiter Role + Owner/Admin check)
 */
export async function uploadBanner(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No banner image file provided.' });
    }

    if (!req.user?.companyId) {
      return res.status(404).json({ message: 'No company associated with your account.' });
    }

    // Role-based permission guard
    const companyRole = req.user.companyRole || 'recruiter';
    if (!['owner', 'admin'].includes(companyRole)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
      return res.status(403).json({ message: 'Only Company Admins or Owners can modify company details.' });
    }

    const db = await getDb();
    const relativeUrl = await saveImage(req.file, 'banner');

    // Update in database
    const updated = await db.company.update({
      where: { id: req.user.companyId },
      data: { banner: relativeUrl }
    });

    return res.json({
      message: 'Banner uploaded successfully.',
      banner: relativeUrl,
      company: updated
    });
  } catch (error) {
    console.error('[COMPANY] Error uploading banner:', error.message);
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    return res.status(400).json({ message: error.message || 'Failed to upload banner.' });
  }
}

