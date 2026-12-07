import { useState, useEffect } from 'react';
import { 
  Monitor, Calendar, Clock, Video, Plus, X, ChevronRight, 
  CheckCircle2, XCircle, Star, MessageSquare, User, Briefcase,
  ArrowRight, ExternalLink
} from 'lucide-react';
import { apiCall } from '../utils/api';

const STORAGE_KEY = 'techInterviews';

const PLATFORMS = ['Google Meet', 'Microsoft Teams', 'Zoom', 'In-Person'];

const STATUS_COLORS = {
  scheduled: { bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.3)', text: '#3b82f6', label: 'Scheduled' },
  completed: { bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', text: '#f59e0b', label: 'Completed' },
  passed: { bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', text: '#10b981', label: 'Passed' },
  rejected: { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', text: '#ef4444', label: 'Rejected' },
};

// Eligible statuses — candidates who have passed at least one assessment round
const ELIGIBLE_STATUSES = [
  'CODING_PASSED', 'TECHNICAL_PASSED', 'COMMUNICATION_PASSED',
  'TECHNICAL_COMPLETED', 'CODING_COMPLETED', 'COMMUNICATION_COMPLETED',
  'INTERVIEW_SCHEDULED'
];

export default function TechnicalInterviewPanel({ candidates = [], setCandidates, addToast }) {
  const [interviews, setInterviews] = useState([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  // Schedule form
  const [form, setForm] = useState({
    candidateId: '',
    interviewer: '',
    date: '',
    time: '',
    duration: 60,
    platform: 'Google Meet',
    meetingLink: '',
    notes: '',
  });

  // Feedback form
  const [feedback, setFeedback] = useState({
    score: 7,
    strengths: '',
    concerns: '',
    recommendation: 'advance',
    notes: '',
  });

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setInterviews(JSON.parse(saved));
    } catch (e) { console.error('Failed to load tech interviews:', e); }
  }, []);

  // Save to localStorage
  const persist = (data) => {
    setInterviews(data);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  };

  // Get eligible candidates (passed assessments and not already scheduled)
  const scheduledCandIds = new Set(interviews.filter(i => i.status !== 'rejected').map(i => i.candidateId));
  const eligibleCandidates = candidates.filter(c => {
    const status = (c.status || '').toUpperCase();
    return ELIGIBLE_STATUSES.includes(status) && !scheduledCandIds.has(c.id);
  });

  const handleSchedule = async (e) => {
    e.preventDefault();
    const cand = candidates.find(c => String(c.id) === String(form.candidateId));
    if (!cand) { addToast('Please select a candidate.', 'error'); return; }
    if (!form.interviewer.trim()) { addToast('Please enter interviewer name.', 'error'); return; }
    if (!form.date || !form.time) { addToast('Please set date and time.', 'error'); return; }

    const newInterview = {
      id: `ti-${Date.now()}`,
      candidateId: cand.id,
      candidateName: cand.name,
      candidateEmail: cand.email,
      position: cand.position || 'Candidate',
      interviewer: form.interviewer.trim(),
      date: form.date,
      time: form.time,
      duration: form.duration,
      platform: form.platform,
      meetingLink: form.meetingLink.trim(),
      notes: form.notes.trim(),
      status: 'scheduled',
      createdAt: new Date().toISOString(),
      feedback: null,
    };

    persist([newInterview, ...interviews]);

    // Update candidate status
    if (setCandidates) {
      const updated = candidates.map(c =>
        c.id === cand.id
          ? { ...c, status: 'TECH_INTERVIEW_SCHEDULED', history: [{ date: new Date().toLocaleString(), event: `Technical interview scheduled with ${form.interviewer}` }, ...(c.history || [])] }
          : c
      );
      setCandidates(updated);
    }

    // Send interview invitation email via backend API
    try {
      await apiCall('/api/schedules', 'POST', {
        candidate_id: cand.id,
        interviewer_name: form.interviewer.trim(),
        date: form.date,
        time: form.time,
        duration: form.duration,
        platform: form.platform,
        meeting_link: form.meetingLink.trim(),
        notes: form.notes.trim(),
      });
      addToast(`Technical interview scheduled for ${cand.name} — invitation email sent!`, 'success');
    } catch (err) {
      console.warn('Interview scheduled locally but email failed:', err);
      addToast(`Technical interview scheduled for ${cand.name} (email notification could not be sent)`, 'warning');
    }

    setShowScheduleModal(false);
    setForm({ candidateId: '', interviewer: '', date: '', time: '', duration: 60, platform: 'Google Meet', meetingLink: '', notes: '' });
  };

  const handleMarkCompleted = (interview) => {
    setSelectedInterview(interview);
    setFeedback({ score: 7, strengths: '', concerns: '', recommendation: 'advance', notes: '' });
    setShowFeedbackModal(true);
  };

  const handleSubmitFeedback = (e) => {
    e.preventDefault();
    if (!selectedInterview) return;

    const newStatus = feedback.recommendation === 'advance' ? 'passed' : 'rejected';
    const updated = interviews.map(i =>
      i.id === selectedInterview.id
        ? { ...i, status: newStatus, feedback: { ...feedback }, completedAt: new Date().toISOString() }
        : i
    );
    persist(updated);

    // Update candidate status
    if (setCandidates) {
      const candStatus = newStatus === 'passed' ? 'TECH_INTERVIEW_PASSED' : 'REJECTED';
      const updatedCands = candidates.map(c =>
        c.id === selectedInterview.candidateId
          ? { ...c, status: candStatus, history: [{ date: new Date().toLocaleString(), event: newStatus === 'passed' ? `Passed technical interview (Score: ${feedback.score}/10)` : `Rejected after technical interview (Score: ${feedback.score}/10)` }, ...(c.history || [])] }
          : c
      );
      setCandidates(updatedCands);
    }

    setShowFeedbackModal(false);
    setSelectedInterview(null);
    addToast(
      newStatus === 'passed'
        ? `${selectedInterview.candidateName} passed the technical interview!`
        : `${selectedInterview.candidateName} was rejected after technical interview.`,
      newStatus === 'passed' ? 'success' : 'error'
    );
  };

  const handleDelete = (id) => {
    if (!window.confirm('Remove this interview record?')) return;
    persist(interviews.filter(i => i.id !== id));
    addToast('Interview record removed.', 'success');
  };

  // Filter interviews by tab
  const filtered = activeTab === 'all' ? interviews
    : interviews.filter(i => i.status === activeTab);

  const counts = {
    all: interviews.length,
    scheduled: interviews.filter(i => i.status === 'scheduled').length,
    completed: interviews.filter(i => i.status === 'completed').length,
    passed: interviews.filter(i => i.status === 'passed').length,
    rejected: interviews.filter(i => i.status === 'rejected').length,
  };

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: '10px',
    border: '1px solid var(--border-color)', outline: 'none',
    background: '#fff', color: 'var(--text-primary)', fontSize: '0.88rem',
    transition: 'border-color 0.2s',
  };

  const labelStyle = {
    fontSize: '0.78rem', fontWeight: '700', color: 'var(--text-secondary)',
    textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px', display: 'block',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Monitor size={24} style={{ color: '#8b5cf6' }} />
            Technical Interview Panel
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Schedule and review technical interviews for assessment-qualified candidates.
          </p>
        </div>
        <button
          onClick={() => setShowScheduleModal(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px',
            background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', color: 'white',
            border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '0.88rem',
            cursor: 'pointer', boxShadow: '0 4px 14px rgba(139,92,246,0.3)',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(139,92,246,0.4)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(139,92,246,0.3)'; }}
        >
          <Plus size={16} /> Schedule Interview
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '4px', border: '1px solid var(--border-color)' }}>
        {[
          { key: 'all', label: 'All' },
          { key: 'scheduled', label: 'Scheduled' },
          { key: 'passed', label: 'Passed' },
          { key: 'rejected', label: 'Rejected' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: '10px', border: 'none',
              background: activeTab === tab.key ? 'var(--primary)' : 'transparent',
              color: activeTab === tab.key ? '#fff' : 'var(--text-secondary)',
              fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {tab.label} ({counts[tab.key]})
          </button>
        ))}
      </div>

      {/* Interview Cards */}
      {filtered.length === 0 ? (
        <div className="glass-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <Monitor size={40} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: '600', margin: '0 0 4px' }}>No interviews found</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
            {activeTab === 'all' ? 'Schedule your first technical interview to get started.' : `No ${activeTab} interviews.`}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {filtered.map(interview => {
            const statusStyle = STATUS_COLORS[interview.status] || STATUS_COLORS.scheduled;
            return (
              <div key={interview.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', border: `1px solid ${statusStyle.border}`, transition: 'all 0.2s' }}>
                {/* Top: Name & Status */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '42px', height: '42px', borderRadius: '12px',
                      background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontWeight: '800', fontSize: '0.95rem', flexShrink: 0,
                    }}>
                      {interview.candidateName?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--text-primary)' }}>{interview.candidateName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{interview.position}</div>
                    </div>
                  </div>
                  <span style={{
                    padding: '4px 10px', borderRadius: '8px', fontSize: '0.72rem',
                    fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em',
                    background: statusStyle.bg, color: statusStyle.text, border: `1px solid ${statusStyle.border}`,
                  }}>
                    {statusStyle.label}
                  </span>
                </div>

                {/* Interview Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Calendar size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <span>{new Date(interview.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <span>{interview.time} · {interview.duration} min</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Video size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <span>{interview.platform}</span>
                    {interview.meetingLink && (
                      <a href={interview.meetingLink} target="_blank" rel="noreferrer" style={{ color: '#3b82f6', display: 'flex', alignItems: 'center', gap: '2px', fontSize: '0.78rem' }}>
                        <ExternalLink size={12} /> Join
                      </a>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <span>Interviewer: {interview.interviewer}</span>
                  </div>
                </div>

                {/* Feedback Summary (if exists) */}
                {interview.feedback && (
                  <div style={{
                    padding: '12px', borderRadius: '10px', fontSize: '0.82rem',
                    background: interview.status === 'passed' ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)',
                    border: `1px solid ${interview.status === 'passed' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'}`,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <Star size={14} style={{ color: '#f59e0b' }} />
                      <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Score: {interview.feedback.score}/10</span>
                    </div>
                    {interview.feedback.strengths && (
                      <div style={{ color: '#10b981', marginBottom: '4px' }}>✓ {interview.feedback.strengths}</div>
                    )}
                    {interview.feedback.concerns && (
                      <div style={{ color: '#ef4444' }}>⚠ {interview.feedback.concerns}</div>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  {interview.status === 'scheduled' && (
                    <button
                      onClick={() => handleMarkCompleted(interview)}
                      style={{
                        flex: 1, padding: '9px 14px', borderRadius: '10px',
                        background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                        color: '#fff', border: 'none', fontWeight: '700', fontSize: '0.82rem',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                        transition: 'all 0.2s',
                      }}
                    >
                      <CheckCircle2 size={14} /> Add Feedback
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(interview.id)}
                    style={{
                      padding: '9px 14px', borderRadius: '10px',
                      background: 'transparent', color: '#ef4444',
                      border: '1px solid rgba(239,68,68,0.2)', fontWeight: '600',
                      fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.2s',
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── SCHEDULE MODAL ─── */}
      {showScheduleModal && (
        <div className="modal-overlay" onClick={() => setShowScheduleModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{
            background: '#fff', color: 'var(--text-primary)', border: '1px solid var(--border-color)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.15)', width: '95%', maxWidth: '560px', borderRadius: '20px',
            maxHeight: '90vh', overflowY: 'auto',
          }}>
            {/* Header */}
            <div style={{
              background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)', padding: '20px 24px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#fff' }}>Schedule Technical Interview</div>
                <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.82rem', marginTop: '2px' }}>
                  {eligibleCandidates.length} eligible candidate{eligibleCandidates.length !== 1 ? 's' : ''}
                </div>
              </div>
              <button onClick={() => setShowScheduleModal(false)} style={{
                background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%',
                width: '32px', height: '32px', cursor: 'pointer', color: '#fff', fontSize: '1.2rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>×</button>
            </div>

            <form onSubmit={handleSchedule} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Candidate *</label>
                <select value={form.candidateId} onChange={e => setForm({ ...form, candidateId: e.target.value })} required style={inputStyle}>
                  <option value="">Select a candidate...</option>
                  {eligibleCandidates.map(c => (
                    <option key={c.id} value={c.id}>{c.name} — {c.position || 'Candidate'} ({c.status})</option>
                  ))}
                  {eligibleCandidates.length === 0 && (
                    <option disabled>No eligible candidates (need assessment pass)</option>
                  )}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Interviewer Name *</label>
                <input type="text" value={form.interviewer} onChange={e => setForm({ ...form, interviewer: e.target.value })} placeholder="e.g. Rajesh Kumar, Senior Engineer" required style={inputStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Date *</label>
                  <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Time *</label>
                  <input type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} required style={inputStyle} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Duration (mins)</label>
                  <input type="number" min="15" max="180" value={form.duration} onChange={e => setForm({ ...form, duration: Number(e.target.value) })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Platform</label>
                  <select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })} style={inputStyle}>
                    {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Meeting Link</label>
                <input type="url" value={form.meetingLink} onChange={e => setForm({ ...form, meetingLink: e.target.value })} placeholder="https://meet.google.com/..." style={inputStyle} />
              </div>

              <div>
                <label style={labelStyle}>Notes to Candidate</label>
                <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Any preparation instructions..." style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowScheduleModal(false)} style={{
                  flex: 1, padding: '11px', borderRadius: '10px', border: '1px solid var(--border-color)',
                  background: 'transparent', color: 'var(--text-secondary)', fontWeight: '700', cursor: 'pointer', fontSize: '0.88rem',
                }}>Cancel</button>
                <button type="submit" style={{
                  flex: 1, padding: '11px', borderRadius: '10px', border: 'none',
                  background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)', color: '#fff',
                  fontWeight: '700', cursor: 'pointer', fontSize: '0.88rem',
                  boxShadow: '0 4px 14px rgba(139,92,246,0.3)',
                }}>Schedule Interview</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── FEEDBACK MODAL ─── */}
      {showFeedbackModal && selectedInterview && (
        <div className="modal-overlay" onClick={() => setShowFeedbackModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{
            background: '#fff', color: 'var(--text-primary)', border: '1px solid var(--border-color)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.15)', width: '95%', maxWidth: '520px', borderRadius: '20px',
            maxHeight: '90vh', overflowY: 'auto',
          }}>
            {/* Header */}
            <div style={{
              background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)', padding: '20px 24px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#fff' }}>Interview Feedback</div>
                <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.82rem', marginTop: '2px' }}>
                  {selectedInterview.candidateName} · {selectedInterview.position}
                </div>
              </div>
              <button onClick={() => setShowFeedbackModal(false)} style={{
                background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%',
                width: '32px', height: '32px', cursor: 'pointer', color: '#fff', fontSize: '1.2rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>×</button>
            </div>

            <form onSubmit={handleSubmitFeedback} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Score */}
              <div>
                <label style={labelStyle}>Technical Score (1-10) *</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input
                    type="range" min="1" max="10" value={feedback.score}
                    onChange={e => setFeedback({ ...feedback, score: Number(e.target.value) })}
                    style={{ flex: 1, accentColor: '#8b5cf6' }}
                  />
                  <span style={{
                    width: '44px', height: '44px', borderRadius: '12px',
                    background: feedback.score >= 7 ? 'rgba(16,185,129,0.1)' : feedback.score >= 5 ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)',
                    color: feedback.score >= 7 ? '#10b981' : feedback.score >= 5 ? '#f59e0b' : '#ef4444',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: '900', fontSize: '1.1rem',
                    border: `1px solid ${feedback.score >= 7 ? 'rgba(16,185,129,0.2)' : feedback.score >= 5 ? 'rgba(245,158,11,0.2)' : 'rgba(239,68,68,0.2)'}`,
                  }}>{feedback.score}</span>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Key Strengths</label>
                <textarea value={feedback.strengths} onChange={e => setFeedback({ ...feedback, strengths: e.target.value })} rows={2} placeholder="Problem-solving, system design, clean code..." style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              <div>
                <label style={labelStyle}>Areas of Concern</label>
                <textarea value={feedback.concerns} onChange={e => setFeedback({ ...feedback, concerns: e.target.value })} rows={2} placeholder="Communication gaps, limited depth in X..." style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              <div>
                <label style={labelStyle}>Recommendation *</label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  {[
                    { key: 'advance', label: 'Advance to HR', icon: ArrowRight, color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)' },
                    { key: 'reject', label: 'Reject', icon: XCircle, color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)' },
                  ].map(opt => (
                    <button
                      key={opt.key} type="button"
                      onClick={() => setFeedback({ ...feedback, recommendation: opt.key })}
                      style={{
                        flex: 1, padding: '12px', borderRadius: '12px', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        fontWeight: '700', fontSize: '0.85rem', transition: 'all 0.2s',
                        background: feedback.recommendation === opt.key ? opt.bg : 'transparent',
                        border: `2px solid ${feedback.recommendation === opt.key ? opt.color : 'var(--border-color)'}`,
                        color: feedback.recommendation === opt.key ? opt.color : 'var(--text-secondary)',
                      }}
                    >
                      <opt.icon size={16} /> {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>Additional Notes</label>
                <textarea value={feedback.notes} onChange={e => setFeedback({ ...feedback, notes: e.target.value })} rows={2} placeholder="Any other observations..." style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowFeedbackModal(false)} style={{
                  flex: 1, padding: '11px', borderRadius: '10px', border: '1px solid var(--border-color)',
                  background: 'transparent', color: 'var(--text-secondary)', fontWeight: '700', cursor: 'pointer', fontSize: '0.88rem',
                }}>Cancel</button>
                <button type="submit" style={{
                  flex: 1, padding: '11px', borderRadius: '10px', border: 'none',
                  background: feedback.recommendation === 'advance' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #dc2626)',
                  color: '#fff', fontWeight: '700', cursor: 'pointer', fontSize: '0.88rem',
                  boxShadow: feedback.recommendation === 'advance' ? '0 4px 14px rgba(16,185,129,0.3)' : '0 4px 14px rgba(239,68,68,0.3)',
                }}>
                  {feedback.recommendation === 'advance' ? 'Advance to HR Round' : 'Reject Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
