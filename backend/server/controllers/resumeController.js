import { getDb } from '../db.js';
import fs from 'fs';
import path from 'path';

export async function analyzeResume(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'Please upload a resume before analysis.' });
  }

  const file = req.file;
  const allowedExtensions = ['.pdf', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return res.status(400).json({ message: 'Unsupported file format. Please upload PDF, DOC, or DOCX files.' });
  }

  const maxSize = 5 * 1024 * 1024;
  if (file.size > maxSize) {
    return res.status(400).json({ message: 'Resume exceeds 5MB limit.' });
  }

  try {
    const jobId = req.body.jobId || null;
    let jobTitle = req.body.jobTitle || 'Senior Software Engineer';
    let company = 'TalentAI Inc.';
    let targetKeywords = req.body.keywords
      ? req.body.keywords.split(',').map(k => k.trim()).filter(Boolean)
      : ['React', 'TypeScript', 'Node.js', 'SQL'];

    const db = await getDb();
    let job = null;
    if (jobId) {
      job = await db.job.findUnique({ where: { id: jobId } });
    }

    if (job) {
      jobTitle = job.title;
      company = job.company || company;
      if (Array.isArray(job.skills) && job.skills.length > 0) {
        targetKeywords = job.skills.map(String);
      }
    }

    let fileText = '';
    try {
      const fileBuffer = fs.readFileSync(file.path);
      if (ext === '.pdf') {
        const { createRequire } = await import('module');
        const require = createRequire(import.meta.url);
        let pdfParseModule = require('pdf-parse');
        
        // Let's resolve the actual parsing function from pdf-parse exports
        let pdfParseFn = typeof pdfParseModule === 'function' ? pdfParseModule : null;
        if (!pdfParseFn && pdfParseModule) {
          if (typeof pdfParseModule.default === 'function') {
            pdfParseFn = pdfParseModule.default;
          } else if (pdfParseModule.default && typeof pdfParseModule.default.default === 'function') {
            pdfParseFn = pdfParseModule.default.default;
          } else {
            // Find any property that is a function
            const keys = Object.keys(pdfParseModule);
            for (const key of keys) {
              if (typeof pdfParseModule[key] === 'function') {
                pdfParseFn = pdfParseModule[key];
                break;
              }
            }
          }
        }
        
        const result = await pdfParseFn(fileBuffer);
        fileText = result.text || '';
      } else {
        fileText = fileBuffer.toString('utf8');
      }
      fileText = fileText.toLowerCase();
    } catch (err) {
      console.error('Error reading uploaded resume for keywords:', err);
    }

    const matchedKeywords = [];
    const missingKeywords = [];
    targetKeywords.forEach(keyword => {
      if (!keyword) return;
      const lowerK = keyword.toLowerCase();
      if (fileText.includes(lowerK)) {
        matchedKeywords.push(keyword);
      } else {
        missingKeywords.push(keyword);
      }
    });

    const parsedSkills = matchedKeywords;
    const atsScore = targetKeywords.length > 0 ? Math.round((matchedKeywords.length / targetKeywords.length) * 100) : 0;
    const eligibilityStatus = atsScore >= 75 ? 'Shortlisted' : 'Rejected';
    const recommendations = [
      `Add context for missing keywords: ${missingKeywords.length > 0 ? missingKeywords.join(', ') : 'None'}.`,
      'Include your GitHub and LinkedIn URLs clearly in the header section.',
      'Begin your experience bullet points with strong action verbs like "Created", "Spearheaded", or "Optimized".'
    ];

    const candidateId = req.user?.id ?? null;
    const candidateName = req.user?.name ?? 'Candidate';
    const candidateEmail = req.user?.email ?? 'candidate@talentai.com';

    const simulatedEmail = {
      to: candidateEmail,
      from: 'careers@talentai.com',
      subject: eligibilityStatus === 'Shortlisted'
        ? `Application Update: Congratulations! You have been shortlisted for ${jobTitle} at ${company}`
        : `Update on your application for ${jobTitle} at ${company}`,
      body: eligibilityStatus === 'Shortlisted'
        ? `Dear ${candidateName},\n\nWe are thrilled to inform you that your resume has successfully passed our initial ATS screening for the ${jobTitle} position at ${company} with an outstanding compatibility score of ${atsScore}%.\n\nOur recruitment team was highly impressed by your qualifications, particularly your alignment with core skills such as ${parsedSkills.slice(0, 3).join(', ')}. We would love to invite you to the next stage of our evaluation process: the AI-driven Technical and Communication Video Interview.\n\nBest regards,\nTalentAI Recruitment Team` 
        : `Dear ${candidateName},\n\nThank you for your interest in the ${jobTitle} position at ${company}. After reviewing your resume against our specific job requirements, we regret to inform you that we will not be moving forward with your candidacy at this time. Our ATS scanner indicated a matching score of ${atsScore}%, which falls below our threshold of 75%.\n\nWe appreciate the time you took to apply and encourage you to refine your resume with the missing keywords and reapply in the future.\n\nBest regards,\nTalentAI Recruitment Team`,
      sentAt: new Date().toISOString()
    };

    let resumeRecord = null;
    if (candidateId) {
      resumeRecord = await db.resume.create({
        data: {
          candidateId,
          jobId: job?.id ?? null,
          filename: file.originalname,
          fileSize: file.size,
          fileType: file.mimetype,
          extractedText: fileText,
          parsedSkills,
          atsScore,
          missingKeywords,
          recommendations,
          eligibilityStatus,
          simulatedEmail,
          jobTitle,
          company
        }
      });
    }

    try {
      fs.unlinkSync(file.path);
    } catch (e) {
      console.warn('Unable to remove uploaded file after analysis:', e);
    }

    return res.json({
      message: 'Resume analyzed successfully!',
      resume: resumeRecord,
      atsScore,
      parsedSkills,
      missingKeywords,
      recommendations,
      jobId: job?.id ?? null,
      jobTitle,
      company,
      eligibilityStatus,
      simulatedEmail,
      matchedCount: parsedSkills.length,
      totalCount: parsedSkills.length + missingKeywords.length
    });
  } catch (error) {
    console.error('Error analyzing resume:', error);
    return res.status(500).json({ message: 'Unable to process the uploaded resume. Please try another file.' });
  }
}
