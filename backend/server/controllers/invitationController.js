import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '../db.js';
import { sendCommunicationInvite, sendAssessmentInvite } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';
import { syncRegistration, syncAssignment } from '../services/dbSyncService.js';

export async function sendInvitation(req, res) {
  const {
    inviteType,
    candidateEmail,
    candidateName,
    candidateId,
    assessmentId,
    jobId,
    jobTitle
  } = req.body;

  if (!inviteType) {
    return res.status(400).json({ message: 'Invite type is required.' });
  }

  if (!candidateEmail || !candidateEmail.toString().includes('@')) {
    return res.status(400).json({ message: 'A valid candidate email is required.' });
  }

  try {
    const db = await getDb();
    const email = candidateEmail.trim().toLowerCase();

    // Always look up by email (most reliable since candidateId may be a directory integer not a DB UUID)
    let candidate = await db.get('SELECT * FROM users WHERE email = ?', [email]);

    const tempPassword = crypto.randomBytes(6).toString('base64url');
    const passwordHash = await bcrypt.hash(tempPassword, 12);
    const expiryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const now = new Date().toISOString();
    const resolvedName = candidateName ? candidateName.trim() : email.split('@')[0];
    const resolvedJobTitle = jobTitle || (inviteType === 'communication' ? 'Communication Round' : 'Technical Assessment');

    if (!candidate) {
      // Create new candidate account
      console.log(`[INVITE] Creating new candidate account for ${email}`);
      const newCandidateId = crypto.randomUUID();
      await db.run(
        'INSERT INTO users (id, name, email, password_hash, role, "emailVerified", status, assessment_type, invitation_status, assessment_status, assessment_link_expiry, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          newCandidateId,
          resolvedName,
          email,
          passwordHash,
          'candidate',
          true,
          'active',
          inviteType,
          'sent',
          'pending',
          expiryDate,
          now,
          now
        ]
      );
      candidate = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    } else {
      // Update existing candidate with new temp password immediately
      console.log(`[INVITE] Updating existing candidate account for ${email} (DB id: ${candidate.id})`);
      await db.run(
        'UPDATE users SET password_hash = ?, assessment_type = ?, invitation_status = ?, assessment_status = ?, assessment_link_expiry = ?, updated_at = ? WHERE id = ?',
        [passwordHash, inviteType, 'sent', 'pending', expiryDate, now, candidate.id]
      );
      // Delete old attempts & results so they get a fresh timer and clean database state
      await db.run('DELETE FROM technical_results WHERE candidate_id = ?', [candidate.id]);
      await db.run('DELETE FROM coding_results WHERE candidate_id = ?', [candidate.id]);
      await db.run('DELETE FROM communication_results WHERE candidate_id = ?', [candidate.id]);
      await db.run('DELETE FROM assessment_attempts WHERE candidate_id = ?', [candidate.id]);
      await db.run('DELETE FROM interviews WHERE candidate_id = ?', [candidate.id]);
      // Re-fetch to get the freshest record
      candidate = await db.get('SELECT * FROM users WHERE id = ?', [candidate.id]);
    }

    if (!candidate) {
      return res.status(500).json({ message: 'Failed to resolve candidate account.' });
    }

    console.log(`[INVITE] Sending ${inviteType} invite to ${candidate.email} (name: ${candidate.name})`);

    if (inviteType === 'communication') {
      const assessmentLink = `${req.headers.origin || 'http://localhost:5176'}/candidate-login.html`;
      let emailResult;
      try {
        emailResult = await sendCommunicationInvite(candidate, resolvedJobTitle, assessmentLink, tempPassword, req.user?.companyId || null);
      } catch (emailErr) {
        console.error('[INVITE] Communication invite email threw:', emailErr.message);
        return res.status(502).json({ message: 'Failed to send communication invite email', error: emailErr.message });
      }

      if (!emailResult?.success) {
        console.error('[INVITE] Communication invite send failed:', emailResult?.error);
        return res.status(502).json({ message: 'Failed to send communication invite email', error: emailResult?.error });
      }

      await db.run(
        'UPDATE users SET pipeline_stage = ?, invitation_status = ?, updated_at = ? WHERE id = ?',
        ['Communication Round Invited', 'sent', now, candidate.id]
      );
      // Sync candidate tables
      await syncRegistration(candidate.id);
      await syncAssignment(candidate.id, 'communication', null, 'pending', null);
      await createNotification(
        candidate.id,
        'comm_round_invited',
        'Communication Round Invitation',
        `You have been invited to the Communication Round for ${resolvedJobTitle}.`,
        jobId || null
      );

      console.log(`[INVITE] ✅ Communication invite sent to ${candidate.email}`);
      return res.json({
        message: 'Invitation sent successfully',
        candidateId: candidate.id,
        emailResult,
        tempPassword,
        previewUrl: emailResult.previewUrl || null
      });

    } else if (inviteType === 'technical') {
      if (!assessmentId) {
        return res.status(400).json({ message: 'Assessment ID is required for technical invites.' });
      }

      const assessment = await db.get('SELECT * FROM assessments WHERE id = ?', [assessmentId]);
      if (!assessment) {
        return res.status(404).json({ message: 'Assessment not found.' });
      }

      const assessmentLink = `${req.headers.origin || 'http://localhost:5176'}/candidate-login.html`;
      let emailResult;
      try {
        emailResult = await sendAssessmentInvite(candidate, assessment.title, assessmentLink, tempPassword, req.user?.companyId || null);
      } catch (emailErr) {
        console.error('[INVITE] Assessment invite email threw:', emailErr.message);
        return res.status(502).json({ message: 'Failed to send assessment invite email', error: emailErr.message });
      }

      if (!emailResult?.success) {
        console.error('[INVITE] Assessment invite send failed:', emailResult?.error);
        return res.status(502).json({ message: 'Failed to send assessment invite email', error: emailResult?.error });
      }

      await db.run(
        'UPDATE users SET assigned_assessment_id = ?, pipeline_stage = ?, invitation_status = ?, updated_at = ? WHERE id = ?',
        [assessmentId, 'Technical Assessment Assigned', 'sent', now, candidate.id]
      );
      // Sync candidate tables
      await syncRegistration(candidate.id);
      await syncAssignment(candidate.id, 'technical', assessmentId, 'pending', null);
      await createNotification(
        candidate.id,
        'assessment_assigned',
        'Technical Assessment Assigned',
        `You have been assigned the assessment: ${assessment.title}`,
        assessmentId
      );

      console.log(`[INVITE] ✅ Technical assessment invite sent to ${candidate.email}`);
      return res.json({
        message: 'Invitation sent successfully',
        candidateId: candidate.id,
        emailResult,
        tempPassword,
        previewUrl: emailResult.previewUrl || null
      });

    } else {
      return res.status(400).json({ message: 'Unsupported invite type.' });
    }
  } catch (error) {
    console.error('[INVITE] Unexpected error sending invitation:', error);
    res.status(500).json({ message: 'Failed to send invitation.', error: error.message });
  }
}
