import nodemailer from 'nodemailer';
import { getDb, prisma } from '../db.js';
import path from 'path';
import fs from 'fs';

function prepareEmailAttachments(html) {
  const attachments = [];
  let updatedHtml = html;

  // Match local upload URLs inside src="..."
  // E.g., src="/uploads/synapse-logo.png" or src="http://localhost:5000/uploads/synapse-logo.png"
  const imgRegex = /(src=["'])(https?:\/\/[^\/]+)?(\/uploads\/[^"']+\.(?:png|jpg|jpeg|gif|svg))(["'])/gi;

  let cidIndex = 1;
  const processedPaths = new Map();

  updatedHtml = html.replace(imgRegex, (fullMatch, before, host, relativePath, after) => {
    const cleanRelativePath = relativePath.replace(/^\//, '');
    const localFilePath = path.resolve(process.cwd(), cleanRelativePath);

    if (fs.existsSync(localFilePath)) {
      let cid = processedPaths.get(localFilePath);
      if (!cid) {
        cid = `img_attachment_${cidIndex++}@talentai.internal`;
        processedPaths.set(localFilePath, cid);
        attachments.push({
          filename: path.basename(localFilePath),
          path: localFilePath,
          cid: cid
        });
      }
      return `${before}cid:${cid}${after}`;
    }
    return fullMatch;
  });

  return { html: updatedHtml, attachments };
}

async function getCompanyBranding(companyId) {
  let companyName = 'VaultSphereAI';
  let primaryColor = '#2563eb';
  let logoUrl = '/uploads/vaultsphere-logo.png'; // Fallback to seed logo

  try {
    const db = await getDb();
    let company = null;
    if (companyId) {
      company = await db.company.findUnique({ where: { id: companyId } });
    }
    if (!company) {
      company = await db.company.findUnique({ where: { slug: 'vaultsphereai' } });
    }
    if (company) {
      companyName = company.name;
      primaryColor = company.primaryColor || company.brandColor || primaryColor;
      logoUrl = company.logo || logoUrl;
    }
  } catch (e) {
    console.warn('[EMAIL] Failed to fetch company details for branding:', e.message);
  }

  return { companyName, primaryColor, logoUrl };
}

function getHeaderBanner(companyName, logoUrl, categoryName = 'Notification') {
  const logoSrc = logoUrl 
    ? (logoUrl.startsWith('http') ? logoUrl : `http://localhost:5000${logoUrl}`) 
    : '';

  return `
    <!-- Banner Header -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background: linear-gradient(90deg, #0f172a 0%, #1e293b 100%); padding: 24px 32px;">
      <tr>
        <td align="left" valign="middle">
          ${logoSrc 
            ? `<img src="${logoSrc}" alt="${companyName} Logo" style="max-height: 36px; display: block;" />` 
            : `<span style="font-weight: 800; font-size: 20px; color: #ffffff; letter-spacing: -0.5px; font-family: 'Inter', sans-serif;">${companyName}</span>`
          }
        </td>
        <td align="right" valign="middle" style="color: rgba(255,255,255,0.4); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; font-family: 'Inter', sans-serif;">
          ${categoryName}
        </td>
      </tr>
    </table>
  `;
}


// Transporter — rebuilt each time so env changes always take effect
async function getTransporter() {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    const t = nodemailer.createTransport({
      host: smtpHost,
      port: Number(smtpPort),
      secure: Number(smtpPort) === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });
    console.log(`[EMAIL] Using Gmail SMTP (${smtpHost}) as ${smtpUser}`);
    return t;
  }

  // Fallback: Ethereal test account (no real emails sent)
  console.warn('[EMAIL] No SMTP credentials found — falling back to Ethereal test SMTP');
  const testAccount = await nodemailer.createTestAccount();
  const t = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass
    }
  });
  console.log('[EMAIL] Ethereal test account created:', testAccount.user);
  return t;
}

export async function sendEmail(candidateId, recipientEmail, subject, htmlBody, type = 'general', companyId = null) {
  console.log(`[EMAIL_SERVICE] Queueing email. Recipient: ${recipientEmail}, Subject: "${subject}", Type: ${type}`);

  let resolvedCompanyId = companyId;
  if (!resolvedCompanyId && candidateId && candidateId !== 0) {
    try {
      const jobApp = await prisma.jobApplication.findFirst({
        where: { candidateId: String(candidateId) },
        select: { companyId: true }
      });
      if (jobApp?.companyId) {
        resolvedCompanyId = jobApp.companyId;
      } else {
        const app = await prisma.application.findFirst({
          where: { candidateId: String(candidateId) },
          select: { companyId: true }
        });
        if (app?.companyId) {
          resolvedCompanyId = app.companyId;
        }
      }
    } catch (e) {
      console.warn('[EMAIL] Failed to auto-resolve companyId for email:', e.message);
    }
  }

  // Log the email as pending using Prisma Client to avoid database errors on missing fields
  const log = await prisma.emailLog.create({
    data: {
      recipientEmail,
      subject,
      body: htmlBody,
      status: 'pending',
      retryCount: 0,
      companyId: resolvedCompanyId || null
    }
  });

  return executeEmailSend(log.id, recipientEmail, subject, htmlBody);
}

export async function executeEmailSend(logId, recipientEmail, subject, htmlBody) {
  if (process.env.NODE_ENV === 'test' || process.env.VITEST) {
    console.log(`[EMAIL_SERVICE] [TEST_MODE] Bypassing real email delivery of ID ${logId} to ${recipientEmail}`);
    try {
      await prisma.emailLog.update({
        where: { id: logId },
        data: {
          status: 'sent',
          deliveredAt: new Date(),
          previewUrl: 'http://mock-preview-url.com',
          providerMessageId: 'mock-msg-id',
          errorMessage: null
        }
      });
    } catch (e) {
      console.warn('[EMAIL_SERVICE] Failed to update emailLog in test mode:', e.message);
    }
    return { success: true, messageId: 'mock-msg-id', previewUrl: 'http://mock-preview-url.com' };
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const resendApiKey = process.env.RESEND_API_KEY;
  const resendFromEmail = process.env.RESEND_FROM_EMAIL;
  const canUseSmtp = smtpHost && smtpUser && smtpPass;
  const canUseResend = resendApiKey && resendApiKey.trim() && resendFromEmail && resendFromEmail.trim();

  console.log(`[EMAIL_SERVICE] Attempting delivery of email ID ${logId} to ${recipientEmail}...`);

  try {
    let messageId;
    let previewUrl = null;

    const { html: processedHtml, attachments } = prepareEmailAttachments(htmlBody);

    if (canUseSmtp) {
      const transport = await getTransporter();
      const info = await transport.sendMail({
        from: process.env.SMTP_FROM || '"TalentAI Recruitment" <noreply@talentai.com>',
        to: recipientEmail,
        subject,
        html: processedHtml,
        attachments
      });
      messageId = info.messageId;
      // getTestMessageUrl returns false for real SMTP (non-Ethereal) — normalize to null
      const rawPreview = nodemailer.getTestMessageUrl(info);
      previewUrl = rawPreview && typeof rawPreview === 'string' ? rawPreview : null;
      console.log(`[EMAIL_SERVICE] SMTP Success (Message ID: ${messageId}) to ${recipientEmail}`);
      if (previewUrl) {
        console.log(`[EMAIL_SERVICE] Test Message Preview URL: ${previewUrl}`);
      }
    } else if (canUseResend) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: resendFromEmail,
          to: recipientEmail,
          subject,
          html: htmlBody
        })
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error?.message || resData.message || 'Resend API error');
      }
      messageId = resData.id;
      console.log(`[EMAIL_SERVICE] Resend API Success (Message ID: ${messageId}) to ${recipientEmail}`);
    } else if (resendApiKey && resendApiKey.trim()) {
      throw new Error('RESEND_FROM_EMAIL is required when using Resend API. Set RESEND_FROM_EMAIL to a verified domain or configure SMTP_* credentials in .env.');
    } else {
      const transport = await getTransporter();
      const info = await transport.sendMail({
        from: process.env.SMTP_FROM || '"TalentAI Recruitment" <noreply@talentai.com>',
        to: recipientEmail,
        subject,
        html: processedHtml,
        attachments
      });
      messageId = info.messageId;
      // Ethereal returns a real preview URL string; normalize to null if not a string
      const rawPreview = nodemailer.getTestMessageUrl(info);
      previewUrl = rawPreview && typeof rawPreview === 'string' ? rawPreview : null;
      console.log(`[EMAIL_SERVICE] Ethereal SMTP Success (Message ID: ${messageId}) to ${recipientEmail}`);
      if (previewUrl) {
        console.log(`[EMAIL_SERVICE] Test Message Preview URL: ${previewUrl}`);
      }
    }

    // Update status to 'sent'
    await prisma.emailLog.update({
      where: { id: logId },
      data: {
        status: 'sent',
        deliveredAt: new Date(),
        previewUrl,
        providerMessageId: messageId,
        errorMessage: null
      }
    });

    return { success: true, messageId, previewUrl };
  } catch (error) {
    console.error(`[EMAIL_SERVICE] Error delivering email ID ${logId} to ${recipientEmail}:`, error.message);

    // Retrieve current retry count from database
    const log = await prisma.emailLog.findUnique({
      where: { id: logId }
    });
    const currentRetryCount = log ? (log.retryCount || 0) : 0;
    const newRetryCount = currentRetryCount + 1;

    let nextStatus = 'failed';
    let nextRetryAt = null;

    if (newRetryCount <= 3) {
      nextStatus = 'pending';
      // Delay intervals: Attempt 1 = 5 mins, Attempt 2 = 15 mins, Attempt 3 = 1 hour
      const delayMs = newRetryCount === 1
        ? 5 * 60 * 1000   // 5 minutes
        : newRetryCount === 2
          ? 15 * 60 * 1000  // 15 minutes
          : 60 * 60 * 1000; // 1 hour
      nextRetryAt = new Date(Date.now() + delayMs);
      console.log(`[EMAIL_SERVICE] Scheduled retry attempt ${newRetryCount} for email ID ${logId} at ${nextRetryAt}`);
    } else {
      console.log(`[EMAIL_SERVICE] Max retry attempts (3) exceeded for email ID ${logId}. Marked as failed.`);
    }

    await prisma.emailLog.update({
      where: { id: logId },
      data: {
        status: nextStatus,
        errorMessage: error.message,
        nextRetryAt,
        retryCount: newRetryCount
      }
    });

    return { success: false, error: error.message };
  }
}

export async function attemptResend(log) {
  const recipient = log.recipientEmail || log.recipient_email;
  return executeEmailSend(log.id, recipient, log.subject, log.body);
}

// Background worker to check and resend failed/queued emails at scheduled times
let retryWorkerInterval = null;
export function startEmailRetryWorker() {
  if (retryWorkerInterval) return;

  if (process.env.DEBUG === 'true') {
    console.log('[EMAIL_RETRY_WORKER] Starting background retry loop worker (runs every 30s)...');
  }
  retryWorkerInterval = setInterval(async () => {
    try {
      const now = new Date();

      // Only retry emails that have a SCHEDULED nextRetryAt (not null)
      // This prevents newly-queued emails (nextRetryAt=null) from being double-sent
      const retryableLogs = await prisma.emailLog.findMany({
        where: {
          status: 'pending',
          nextRetryAt: {
            not: null,
            lte: now
          }
        }
      });

      for (const log of retryableLogs) {
        // Mark as 'sending' first to prevent another worker cycle picking it up
        await prisma.emailLog.update({
          where: { id: log.id },
          data: { status: 'sending' }
        });
        console.log(`[EMAIL_RETRY_WORKER] Retrying email ID ${log.id} to ${log.recipientEmail}...`);
        await executeEmailSend(log.id, log.recipientEmail, log.subject, log.body);
      }
    } catch (error) {
      console.error('[EMAIL_RETRY_WORKER] Error in retry worker cycle:', error);
    }
  }, 30000);
}


export async function sendCommunicationInvite(candidate, jobTitle, assessmentLink, tempPassword, companyId = null) {
  const { companyName, logoUrl, primaryColor } = await getCompanyBranding(companyId);
  const subject = `Invitation to Communication Assessment - ${jobTitle} | ${companyName}`;
  const headerHtml = getHeaderBanner(companyName, logoUrl, 'AI Communication evaluation');

  const html = `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 640px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
      <div style="background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); overflow: hidden;">
        ${headerHtml}
        <div style="padding: 40px;">
          <h1 style="color: #0f172a; font-size: 22px; margin-bottom: 20px; line-height: 1.3;">AI Communication Evaluation 🎙️</h1>
          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 16px;">
            You are invited to the final stage of your evaluation for the <strong>${jobTitle}</strong> position.
          </p>
          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 24px;">
            The final assessment step is a **15-minute AI Communication evaluation** that will test your spoken English, fluency, confidence, and behavioral match.
          </p>

          ${tempPassword ? `
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
            <p style="margin: 0 0 8px 0; font-weight: 600; color: #1e3a8a;">Your Login Details:</p>
            <p style="margin: 4px 0; color: #1e293b;"><strong>Portal:</strong> <a href="${assessmentLink}">Go to Assessment Portal</a></p>
            <p style="margin: 4px 0; color: #1e293b;"><strong>Username:</strong> ${candidate.email}</p>
            <p style="margin: 4px 0; color: #1e293b;"><strong>Password:</strong> <code style="background: #fff; padding: 2px 6px; border-radius: 4px; border: 1px solid #bfdbfe;">${tempPassword}</code></p>
          </div>` : ''}

          <div style="text-align: center; margin: 32px 0;">
            <a href="${assessmentLink}" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px ${primaryColor}33;">
              Start Communication Round
            </a>
          </div>

          <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; font-size: 14px; color: #78350f; margin-bottom: 24px;">
            <strong>Instructions:</strong> Please ensure you are in a quiet room with a working microphone and web camera. The browser will prompt for camera and microphone access.
          </div>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 28px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
        </div>
      </div>
    </div>
  `;
  const result = await sendEmail(candidate.id, candidate.email, subject, html, 'communication_invite', companyId);
  if (!result.success) {
    throw new Error(result.error || 'Failed to send communication invite email.');
  }
  return result;
}

export async function sendAssessmentInvite(candidate, assessmentTitle, assessmentLink, tempPassword, companyId = null) {
  const { companyName, logoUrl, primaryColor } = await getCompanyBranding(companyId);
  const subject = `Unified Candidate Assessment Setup - ${assessmentTitle} | ${companyName}`;
  const headerHtml = getHeaderBanner(companyName, logoUrl, 'Assessment Invitation');
  const deadlineDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' });

  const html = `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
      <div style="background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); overflow: hidden;">
        ${headerHtml}
        <div style="padding: 40px;">
          <h1 style="color: #0f172a; font-size: 22px; margin-bottom: 20px; line-height: 1.3;">Candidate Assessment Invitation</h1>

          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 16px;">Dear <strong>${candidate.name || 'Candidate'}</strong>,</p>
          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 16px;">Greetings from the recruitment team.</p>
          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 16px;">Your application has been moved to the next step of our selection process. We invite you to access your candidate assessment portal to complete the required evaluation rounds.</p>
          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 20px;">You will go through the <strong>Unified Assessment Process</strong>, which runs sequentially through the following stages:</p>
          
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px; font-size: 14px; color: #1e293b;">
            <div style="margin-bottom: 10px;"><strong>1. Technical Round (MCQs):</strong> Core theoretical skills checking.</div>
            <div style="margin-bottom: 10px;"><strong>2. Coding Round:</strong> Hands-on program coding challenges.</div>
            <div><strong>3. Voice Communication Round:</strong> Verbal spoken response evaluation.</div>
          </div>

          ${tempPassword ? `
          <div style="background: linear-gradient(135deg, #eff6ff, #f0fdf4); border: 1px solid #bfdbfe; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
            <div style="font-size: 13px; font-weight: 700; text-transform: uppercase; color: #1d4ed8; margin-bottom: 14px; letter-spacing: 0.5px;">🔐 Login Credentials</div>
            <table style="width: 100%; font-size: 14px; color: #1e293b;">
              <tr><td style="padding: 6px 0; color: #64748b; width: 40%;">Assessment Portal:</td><td style="padding: 6px 0;"><a href="${assessmentLink}" style="color: #2563eb; font-weight: 600;">Go to Portal</a></td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">Email Address:</td><td style="padding: 6px 0; font-weight: 600;">${candidate.email}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">Temporary Password:</td><td style="padding: 6px 0; font-weight: 700; font-family: monospace; font-size: 16px; color: #0f172a; background: #fff; padding: 4px 12px; border-radius: 6px; border: 1px solid #e2e8f0;">${tempPassword}</td></tr>
            </table>
          </div>` : ''}

          <div style="background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
            <div style="font-size: 13px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 14px; letter-spacing: 0.5px;">Assessment Details</div>
            <table style="width: 100%; font-size: 14px; color: #1e293b;">
              <tr><td style="padding: 6px 0; color: #64748b; width: 40%;">Assessment Type:</td><td style="padding: 6px 0; font-weight: 600;">Unified Multi-Round Evaluation</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">Assessment Name:</td><td style="padding: 6px 0; font-weight: 600;">${assessmentTitle}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">Assessment Deadline:</td><td style="padding: 6px 0; font-weight: 600;">${deadlineDate}</td></tr>
            </table>
          </div>

          <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
            <div style="font-size: 13px; font-weight: 700; text-transform: uppercase; color: #92400e; margin-bottom: 14px; letter-spacing: 0.5px;">⚠️ Important Instructions & Requirements</div>
            <ul style="font-size: 14px; color: #475569; line-height: 1.8; margin: 0; padding-left: 18px;">
              <li><strong>Hardware Checklist:</strong> Ensure you are using a device with a working <strong>web camera</strong> and <strong>microphone</strong>. Both are required.</li>
              <li>Click the Assessment Portal link above and log in using the provided credentials.</li>
              <li>After successful login, you will begin with the Technical Round.</li>
              <li><strong>Resumption Support:</strong> If your session gets interrupted or browser tab is accidentally closed, simply log back in to resume from your current active round.</li>
              <li>Do not switch tabs or share your login credentials with anyone.</li>
            </ul>
          </div>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${assessmentLink}" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 36px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 12px ${primaryColor}33;">Start Unified Assessment</a>
          </div>

          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 8px;">If you encounter any technical issues, please contact us at <strong>support@talentai.com</strong>.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 28px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
        </div>
      </div>
    </div>
  `;
  const result = await sendEmail(candidate.id, candidate.email, subject, html, 'assessment_invite', companyId);
  if (!result.success) {
    throw new Error(result.error || 'Failed to send assessment invite email.');
  }
  return result;
}

export async function sendInterviewInvite(candidate, schedule, jobTitle, companyId = null) {
  const { companyName, logoUrl, primaryColor } = await getCompanyBranding(companyId);
  const subject = `HR Interview Scheduled — ${companyName}`;
  const headerHtml = getHeaderBanner(companyName, logoUrl, 'Interview Details');

  const html = `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 640px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
      <div style="background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); overflow: hidden;">
        ${headerHtml}
        <div style="padding: 40px;">
          <h1 style="color: #0f172a; font-size: 22px; margin-bottom: 16px; line-height: 1.3;">HR Interview Scheduled 📅</h1>
          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 16px;">
            Your HR interview for <strong>${jobTitle}</strong> has been scheduled.
          </p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin: 24px 0;">
            <p style="margin: 8px 0; color: #1e293b;"><strong>Date:</strong> ${schedule.date}</p>
            <p style="margin: 8px 0; color: #1e293b;"><strong>Time:</strong> ${schedule.time}</p>
            <p style="margin: 8px 0; color: #1e293b;"><strong>Duration:</strong> ${schedule.duration} minutes</p>
            <p style="margin: 8px 0; color: #1e293b;"><strong>Platform:</strong> ${schedule.platform}</p>
            <p style="margin: 8px 0; color: #1e293b;"><strong>Interviewer:</strong> ${schedule.interviewer_name}</p>
          </div>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${schedule.meeting_link}" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px ${primaryColor}33;">
              Join Meeting
            </a>
          </div>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 28px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0;">
            © ${new Date().getFullYear()} ${companyName}. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  `;
  const result = await sendEmail(candidate.id, candidate.email, subject, html, 'interview_invite', companyId);
  if (!result.success) {
    throw new Error(result.error || 'Failed to send interview invite email.');
  }
  return result;
}

export async function sendApplicationConfirmation(candidate, jobTitle, companyId = null) {
  const { companyName, logoUrl, primaryColor } = await getCompanyBranding(companyId);
  const subject = `Application Received – ${jobTitle} | ${companyName}`;
  const headerHtml = getHeaderBanner(companyName, logoUrl, 'Application Confirmation');

  const html = `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 640px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
      <div style="background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); overflow: hidden;">
        ${headerHtml}
        <!-- Body Content -->
        <div style="padding: 40px;">
          <p style="color: #1e293b; font-size: 16px; font-family: 'Inter', sans-serif; margin-top: 0; margin-bottom: 20px;">Hi ${candidate.name || 'Candidate'},</p>
          
          <p style="color: #475569; font-size: 15px; line-height: 1.7; font-family: 'Inter', sans-serif; margin-bottom: 20px;">
            Thank you for applying for the role of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>. We appreciate your interest and the effort you invested in your application.
          </p>
          
          <p style="color: #475569; font-size: 15px; line-height: 1.7; font-family: 'Inter', sans-serif; margin-bottom: 24px;">
            We will review your application, and if you are shortlisted, you will proceed to the next step in the process, which may include an initial screening and/or an online assessment. You will be notified of your status accordingly.
          </p>

          <!-- What's Next Section -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
            <p style="color: #0f172a; font-size: 14px; font-weight: 700; margin-top: 0; margin-bottom: 8px; font-family: 'Inter', sans-serif;">What happens next?</p>
            <p style="color: #475569; font-size: 13px; line-height: 1.6; margin: 0; font-family: 'Inter', sans-serif;">
              Our screening team and AI evaluation agents are currently reviewing your profile and resume. If your profile matches the role requirements, you will receive an invitation containing your candidate portal login details and instructions for the assessment round.
            </p>
          </div>

          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 28px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0; font-family: 'Inter', sans-serif;">© ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
        </div>
      </div>
    </div>
  `;
  const result = await sendEmail(0, candidate.email, subject, html, 'application_confirmation', companyId);
  if (!result.success) {
    console.warn('[EMAIL] Application confirmation failed:', result.error);
  }
  return result;
}

export async function sendShortlistNotification(candidate, jobTitle, tempPassword, companyId = null) {
  const { companyName, logoUrl, primaryColor } = await getCompanyBranding(companyId);
  const subject = `Application Update for ${jobTitle} | ${companyName}`;
  const headerHtml = getHeaderBanner(companyName, logoUrl, 'Application Update');
  const candidatePortalUrl = process.env.CANDIDATE_PORTAL_URL || 'http://localhost:5173/candidate-login';

  const html = `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 640px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
      <div style="background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); overflow: hidden;">
        ${headerHtml}
        <div style="padding: 40px;">
          <h1 style="color: #0f172a; font-size: 22px; margin-bottom: 16px;">Application Update</h1>
          <p style="color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 24px;">Your application for the <strong>${jobTitle}</strong> position has been reviewed. We invite you to take the next steps in our hiring process.</p>
          ${tempPassword ? `
          <div style="background: linear-gradient(135deg, #eff6ff, #f0fdf4); border: 1px solid #bfdbfe; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
            <div style="font-size: 13px; font-weight: 700; text-transform: uppercase; color: #1d4ed8; margin-bottom: 14px;">🔐 Your Candidate Portal Credentials</div>
            <table style="width: 100%; font-size: 14px; color: #1e293b;">
              <tr><td style="padding: 6px 0; color: #64748b; width: 40%;">Portal:</td><td><a href="${candidatePortalUrl}" style="color: #2563eb; font-weight: 600;">Go to Portal</a></td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">Email:</td><td style="font-weight: 600;">${candidate.email}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">Password:</td><td style="font-weight: 700; font-family: monospace; font-size: 16px; background: #fff; padding: 4px 12px; border-radius: 6px; border: 1px solid #e2e8f0;">${tempPassword}</td></tr>
            </table>
          </div>
          ` : ''}
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
            <p style="color: #92400e; font-size: 14px; margin: 0;"><strong>⚠️ Next Steps:</strong><br/>Log in to your candidate portal and complete your profile. You will receive an Assessment Invitation from your recruiter shortly.</p>
          </div>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${candidatePortalUrl}" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 36px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 12px rgba(16,185,129,0.3);">Access Candidate Portal</a>
          </div>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 28px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
        </div>
      </div>
    </div>
  `;
  const result = await sendEmail(0, candidate.email, subject, html, 'shortlist_notification', companyId);
  if (!result.success) {
    console.warn('[EMAIL] Shortlist notification failed:', result.error);
  }
  return result;
}

export async function sendRecruiterInvitation(invitation, company, inviter, inviteLink) {
  const subject = `Invitation to join ${company.name} recruitment team on TalentAI`;
  const primaryColor = company.primaryColor || company.brandColor || '#10b981';
  const logoHtml = company.logo 
    ? `<img src="${company.logo.startsWith('http') ? company.logo : `http://localhost:5000${company.logo}`}" alt="${company.name} Logo" style="max-height: 50px; margin-bottom: 20px; border-radius: 8px;" />`
    : `<div style="width: 48px; height: 48px; border-radius: 8px; background: linear-gradient(135deg, ${primaryColor}, #059669); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 900; font-size: 1.5rem; margin: 0 auto 20px;">${company.name.charAt(0).toUpperCase()}</div>`;

  const html = `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1e293b; background-color: #f8fafc;">
      <div style="background-color: #ffffff; border-radius: 16px; padding: 40px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); text-align: center;">
        ${logoHtml}
        <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 16px;">You've been invited!</h2>
        <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 16px; text-align: left;">
          Hi there,
        </p>
        <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 24px; text-align: left;">
          <strong>${inviter.name}</strong> has invited you to join the recruitment team at <strong>${company.name}</strong> as a <strong>${invitation.role}</strong>.
        </p>
        <div style="margin: 32px 0;">
          <a href="${inviteLink}" style="display: inline-block; padding: 14px 32px; background-color: ${primaryColor}; color: #ffffff; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 12px ${primaryColor}4d;">Accept Invitation</a>
        </div>
        <p style="font-size: 13px; color: #64748b; line-height: 1.6; text-align: left; background: #f1f5f9; padding: 16px; border-radius: 10px; margin-bottom: 28px;">
          <strong>⚠️ Note:</strong> This invitation link will expire on <strong>${new Date(invitation.expiresAt).toLocaleDateString()}</strong> (7 days from now). 
          If you already have an account on TalentAI with this email address, you will simply join this company team after authentication. If not, you will create a password to complete registration.
        </p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 28px 0;" />
        <p style="font-size: 12px; color: #94a3b8; margin: 0;">
          © ${new Date().getFullYear()} ${company.name}. Powered by TalentAI.
        </p>
      </div>
    </div>
  `;

  const result = await sendEmail(0, invitation.email, subject, html, 'recruiter_invitation', company.id);
  if (!result.success) {
    console.warn('[EMAIL] Recruiter invitation email failed:', result.error);
  }
  return result;
}

