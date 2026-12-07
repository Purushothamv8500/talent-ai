import { getDb } from '../db.js';
import { sendInterviewInvite } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';

export async function scheduleInterview(req, res) {
  const { candidate_id, job_id, interviewer_name, date, time, duration, platform, meeting_link, notes } = req.body;
  const companyId = req.user?.companyId || null;

  try {
    const db = await getDb();
    
    // Create schedule
    const schedule = await db.interviewSchedule.create({
      data: {
        candidateId: candidate_id,
        jobId: job_id || null,
        companyId,
        interviewerName: interviewer_name,
        date: date ? new Date(date) : null,
        time,
        duration: duration ? Number(duration) : null,
        platform,
        meetingLink: meeting_link,
        notes,
        status: 'scheduled'
      }
    });

    const scheduleId = schedule.id;

    // Get candidate and job info
    const candidate = await db.user.findUnique({ where: { id: candidate_id } });
    const job = job_id ? await db.job.findUnique({ where: { id: job_id } }) : null;
    const jobTitle = job ? job.title : 'General Practice';

    if (candidate) {
        // Send email
        await sendInterviewInvite(candidate, { date, time, duration, platform, interviewer_name, meeting_link }, jobTitle, companyId);
    }

    // Update pipeline stage
    await db.user.update({
      where: { id: candidate_id },
      data: { pipelineStage: 'HR Interview Scheduled' }
    });

    // Create notification
    await createNotification(candidate_id, 'interview_scheduled', 'Interview Scheduled', `Your HR interview for ${jobTitle} has been scheduled.`, scheduleId);

    res.status(201).json({ message: 'Interview scheduled successfully', id: scheduleId });
  } catch (error) {
    console.error('Error scheduling interview:', error);
    res.status(500).json({ message: 'Error scheduling interview' });
  }
}

export async function rescheduleInterview(req, res) {
  const id = req.params.id;
  const { date, time, duration, platform, meeting_link, notes } = req.body;

  try {
    const db = await getDb();
    const existing = await db.interviewSchedule.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Interview schedule not found.' });
    }

    // Tenant isolation check
    if (req.user?.companyId) {
      if (existing.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to update this schedule." });
      }
    }

    await db.interviewSchedule.update({
      where: { id },
      data: {
        date: date ? new Date(date) : null,
        time,
        duration: duration ? Number(duration) : null,
        platform,
        meetingLink: meeting_link,
        notes,
        status: 'rescheduled'
      }
    });

    res.json({ message: 'Interview rescheduled successfully' });
  } catch (error) {
    console.error('Error rescheduling interview:', error);
    res.status(500).json({ message: 'Error rescheduling interview' });
  }
}

export async function cancelInterview(req, res) {
  const id = req.params.id;

  try {
    const db = await getDb();
    const existing = await db.interviewSchedule.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Interview schedule not found.' });
    }

    // Tenant isolation check
    if (req.user?.companyId) {
      if (existing.companyId !== req.user.companyId) {
        return res.status(403).json({ message: "You don't have permission to cancel this interview." });
      }
    }

    await db.interviewSchedule.update({
      where: { id },
      data: { status: 'cancelled' }
    });
    
    res.json({ message: 'Interview cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling interview:', error);
    res.status(500).json({ message: 'Error cancelling interview' });
  }
}

export async function getSchedules(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;
    const where = companyId ? { companyId } : {};

    const schedules = await db.interviewSchedule.findMany({
      where,
      orderBy: { date: 'asc' }
    });
    
    res.json(schedules);
  } catch (error) {
    console.error('Error fetching schedules:', error);
    res.status(500).json({ message: 'Error fetching schedules' });
  }
}

export async function getCandidateSchedule(req, res) {
  try {
    const db = await getDb();
    const schedules = await db.interviewSchedule.findMany({
      where: { candidateId: req.user.id },
      orderBy: { date: 'asc' }
    });
    res.json(schedules);
  } catch (error) {
    console.error('Error fetching candidate schedule:', error);
    res.status(500).json({ message: 'Error fetching candidate schedule' });
  }
}
