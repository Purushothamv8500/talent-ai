import React, { useState, useEffect } from 'react';
import { Mail, Upload, Calendar, Trash2, Send, Check, AlertTriangle, Eye, RefreshCw, HelpCircle } from 'lucide-react';
import { apiCall } from '../utils/api';

export default function InvitationsCenter({ jobs, candidates, setCandidates, addToast }) {
  const [activeTab, setActiveTab] = useState('send'); // 'send' | 'track' | 'bulk'
  const [selectedCandidate, setSelectedCandidate] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState('');
  const [expiryDays, setExpiryDays] = useState('24');
  const [csvContent, setCsvContent] = useState('');
  const [bulkSelectedAssessment, setBulkSelectedAssessment] = useState('');
  const [inviteMode, setInviteMode] = useState('single'); // 'single' | 'bulk-emails'
  const [bulkEmailsText, setBulkEmailsText] = useState('');
  
  // Dynamic lists from backend
  const [assessments, setAssessments] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  
  // Loading & interactive states
  const [loading, setLoading] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [resendingLogId, setResendingLogId] = useState(null);
  const [hoveredLogId, setHoveredLogId] = useState(null);

  // Fetch assessments and live email logs
  const fetchAssessments = async () => {
    try {
      const data = await apiCall('/api/assessments');
      setAssessments(data);
    } catch (err) {
      console.error('Failed to fetch assessments:', err);
    }
  };

  const fetchEmailLogs = async () => {
    setLoadingLogs(true);
    try {
      const data = await apiCall('/api/emails/logs');
      // Sort by newest log ID on top
      const sorted = [...data].sort((a, b) => b.id - a.id);
      setEmailLogs(sorted);
    } catch (err) {
      console.error('Failed to fetch email logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchAssessments();
    fetchEmailLogs();
  }, []);

  const handleSendInvite = async (e) => {
    e.preventDefault();

    if (inviteMode === 'single') {
      if (!selectedCandidate || !selectedAssessment) {
        addToast('Please select a candidate and an assessment.', 'error');
        return;
      }

      const candObj = candidates.find(c => String(c.id) === String(selectedCandidate));
      if (!candObj) {
        addToast('Selected candidate not found.', 'error');
        return;
      }

      setLoading(true);
      try {
        const assessmentId = selectedAssessment;
        const assessObj = assessments.find(a => String(a.id) === String(assessmentId));
        const assessmentTitle = assessObj ? assessObj.title : 'Technical Assessment';

        const response = await apiCall(`/api/assessments/${assessmentId}/assign`, {
          method: 'POST',
          body: JSON.stringify({
            candidateId: candObj.id,
            candidateEmail: candObj.email,
            candidateName: candObj.name
          })
        });

        if (response?.emailResult && response.emailResult.success === false) {
          throw new Error(response.emailResult.error || 'Failed to send technical assessment email.');
        }

        // Update local candidate state status
        if (setCandidates) {
          setCandidates(prev => prev.map(c => 
            c.id === candObj.id 
              ? { 
                  ...c, 
                  status: 'TECHNICAL_INVITED',
                  history: [
                    { date: new Date().toLocaleString(), event: `Assigned technical assessment: ${assessmentTitle}` },
                    ...(c.history || [])
                  ]
                } 
              : c
          ));
        }

        addToast(`Technical assessment "${assessmentTitle}" assigned and email sent to ${candObj.name}!`, 'success');

        setSelectedCandidate('');
        setSelectedAssessment('');
        // Reload logs
        fetchEmailLogs();
      } catch (err) {
        console.error('Error dispatching invite:', err);
        addToast(err.message || 'Failed to dispatch email invite.', 'error');
      } finally {
        setLoading(false);
      }
    } else {
      // BULK EMAILS MODE
      if (!bulkEmailsText.trim() || !selectedAssessment) {
        addToast('Please enter candidate emails and select an assessment.', 'error');
        return;
      }

      // Split emails by commas, semicolons, or newlines
      const rawEmails = bulkEmailsText.split(/[,\n;]+/).map(e => e.trim()).filter(e => e.length > 0);
      
      // Filter valid email patterns
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const validEmails = rawEmails.filter(e => emailRegex.test(e));

      if (validEmails.length === 0) {
        addToast('No valid email addresses found.', 'error');
        return;
      }

      if (validEmails.length > 100) {
        addToast('You can invite up to 100 candidates at a time. Please reduce your list.', 'error');
        return;
      }

      setLoading(true);
      let successCount = 0;
      let failCount = 0;

      try {
        for (const email of validEmails) {
          const username = email.split('@')[0];
          const name = username.charAt(0).toUpperCase() + username.slice(1);

          try {
            const assessmentId = selectedAssessment;
            const assessObj = assessments.find(a => String(a.id) === String(assessmentId));
            const assessmentTitle = assessObj ? assessObj.title : 'Technical Assessment';

            const res = await apiCall(`/api/assessments/${assessmentId}/assign`, {
              method: 'POST',
              body: JSON.stringify({
                candidateId: null,
                candidateEmail: email,
                candidateName: name
              })
            });

            if (res?.emailResult && res.emailResult.success === false) {
              throw new Error(res.emailResult.error);
            }

            if (setCandidates && res.candidateId) {
              setCandidates(prev => {
                const exists = prev.some(c => c.email.toLowerCase() === email.toLowerCase());
                if (exists) {
                  return prev.map(c => c.email.toLowerCase() === email.toLowerCase() ? { ...c, status: 'TECHNICAL_INVITED' } : c);
                } else {
                  return [...prev, {
                    id: res.candidateId,
                    name,
                    email,
                    position: 'Technical Candidate',
                    skills: [],
                    status: 'TECHNICAL_INVITED',
                    source: 'Bulk Email Invite',
                    history: [{ date: new Date().toLocaleString(), event: `Assigned technical assessment "${assessmentTitle}" via Bulk Emails` }]
                  }];
                }
              });
            }
            successCount++;
          } catch (err) {
            console.error(`Failed to send bulk invite to ${email}:`, err);
            failCount++;
          }
        }

        if (successCount > 0) {
          addToast(`Bulk invitations sent: ${successCount} successfully!${failCount > 0 ? ` (${failCount} failed)` : ''}`, 'success');
          setBulkEmailsText('');
          setSelectedAssessment('');
          fetchEmailLogs();
        } else {
          addToast('Failed to send bulk invitations.', 'error');
        }
      } catch (err) {
        console.error('Error dispatching bulk invites:', err);
        addToast('Failed to dispatch bulk invitations.', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!csvContent.trim()) {
      addToast('Please paste or upload CSV data.', 'error');
      return;
    }
    if (!bulkSelectedAssessment) {
      addToast('Please select an assessment template for bulk import.', 'error');
      return;
    }

    const rows = csvContent.split('\n').filter(r => r.trim());
    let addedCount = 0;
    let failedCount = 0;

    setLoading(true);
    for (let i = 0; i < rows.length; i++) {
      const parts = rows[i].split(',');
      if (parts.length >= 2) {
        const name = parts[0].trim();
        const email = parts[1].trim();
        if (email.includes('@')) {
          try {
            const assessmentId = bulkSelectedAssessment;
            const assessObj = assessments.find(a => String(a.id) === String(assessmentId));
            const assessmentTitle = assessObj ? assessObj.title : 'Technical Assessment';

            const res = await apiCall(`/api/assessments/${assessmentId}/assign`, {
              method: 'POST',
              body: JSON.stringify({
                candidateId: null,
                candidateEmail: email,
                candidateName: name
              })
            });

            if (res?.emailResult && res.emailResult.success === false) {
              throw new Error(res.emailResult.error || `Failed to send technical assessment invite to ${email}.`);
            }

            if (setCandidates && res.candidateId) {
              setCandidates(prev => {
                const exists = prev.some(c => c.email.toLowerCase() === email.toLowerCase());
                if (exists) {
                  return prev.map(c => c.email.toLowerCase() === email.toLowerCase() ? { ...c, status: 'TECHNICAL_INVITED' } : c);
                } else {
                  return [...prev, {
                    id: res.candidateId,
                    name,
                    email,
                    position: 'Technical Candidate',
                    skills: [],
                    status: 'TECHNICAL_INVITED',
                    source: 'Bulk CSV Upload',
                    history: [{ date: new Date().toLocaleString(), event: `Uploaded and assigned assessment "${assessmentTitle}" via bulk CSV` }]
                  }];
                }
              });
            }
            addedCount++;
          } catch (err) {
            console.error(`Failed to bulk invite: ${name} (${email})`, err);
            failedCount++;
          }
        } else {
          failedCount++;
        }
      } else {
        failedCount++;
      }
    }

    setLoading(false);
    if (addedCount > 0) {
      addToast(`Imported ${addedCount} candidates. Sent ${addedCount} invites successfully!${failedCount > 0 ? ` (${failedCount} rows failed)` : ''}`, 'success');
      setCsvContent('');
      setBulkSelectedAssessment('');
      fetchEmailLogs();
    } else {
      addToast('No valid rows found. Format must be: Name, Email', 'error');
    }
  };

  const handleResend = async (logId) => {
    setResendingLogId(logId);
    try {
      addToast('Sending retry request to backend...', 'info');
      await apiCall(`/api/emails/logs/${logId}/resend`, {
        method: 'POST'
      });
      addToast('Email resent successfully!', 'success');
      fetchEmailLogs();
    } catch (err) {
      console.error('Failed to resend:', err);
      addToast(err.message || 'Failed to resend email.', 'error');
    } finally {
      setResendingLogId(null);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'delivered': return { bg: 'rgba(16, 185, 129, 0.1)', color: '#10b981' };
      case 'opened': return { bg: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' };
      case 'sent': return { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' };
      case 'pending': return { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' };
      case 'failed':
      case 'bounced':
      default:
        return { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' };
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString();
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="invitations-center">
      <div className="ac-header mb-8">
        <div>
          <h2>Assessment Invitations</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Send evaluation invites to candidates, import bulk contact CSV directories, and monitor active link tokens.</p>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="pipeline-tabs" style={{ margin: '0 0 32px 0' }}>
        <button className={`pipeline-tab ${activeTab === 'send' ? 'active' : ''}`} onClick={() => setActiveTab('send')}>Compose Invite</button>
        <button className={`pipeline-tab ${activeTab === 'track' ? 'active' : ''}`} onClick={() => { setActiveTab('track'); fetchEmailLogs(); }}>Track Invites ({emailLogs.length})</button>
        <button className={`pipeline-tab ${activeTab === 'bulk' ? 'active' : ''}`} onClick={() => setActiveTab('bulk')}>Bulk CSV Import</button>
      </div>

      {/* Tab CONTENT: Send Individual Invite */}
      {activeTab === 'send' && (
        <div className="glass-card p-6" style={{ maxWidth: '640px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 24px 0' }}>
            <Send size={20} style={{ color: 'var(--primary)' }} />
            Compose Assessment Invite
          </h3>

          {/* Invite Mode Toggle */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
            <button
              type="button"
              className={`btn ${inviteMode === 'single' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '6px 16px', fontSize: '0.88rem' }}
              onClick={() => setInviteMode('single')}
              disabled={loading}
            >
              Single Candidate
            </button>
            <button
              type="button"
              className={`btn ${inviteMode === 'bulk-emails' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '6px 16px', fontSize: '0.88rem' }}
              onClick={() => setInviteMode('bulk-emails')}
              disabled={loading}
            >
              Bulk Emails List (Max 100)
            </button>
          </div>

          <form onSubmit={handleSendInvite} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {inviteMode === 'single' ? (
              <div>
                <label className="login-label">Select Candidate</label>
                <select 
                  className="login-input" 
                  value={selectedCandidate} 
                  onChange={e => setSelectedCandidate(e.target.value)} 
                  required
                  style={{ cursor: 'pointer' }}
                  disabled={loading}
                >
                  <option value="">-- Choose Candidate --</option>
                  {candidates.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="login-label">Candidate Emails (Comma, semicolon, or newline separated, max 100)</label>
                <textarea
                  className="login-input"
                  rows="5"
                  placeholder="Ex: candidate1@example.com, candidate2@example.com, candidate3@example.com"
                  value={bulkEmailsText}
                  onChange={e => setBulkEmailsText(e.target.value)}
                  required
                  disabled={loading}
                  style={{ fontFamily: 'sans-serif', fontSize: '0.92rem', resize: 'vertical' }}
                />
              </div>
            )}

            <div>
              <label className="login-label">Assign Assessment / Challenge</label>
              <select 
                className="login-input" 
                value={selectedAssessment} 
                onChange={e => setSelectedAssessment(e.target.value)} 
                required
                style={{ cursor: 'pointer' }}
                disabled={loading}
              >
                <option value="">-- Choose Assessment Template --</option>
                {assessments.map(a => (
                  <option key={a.id} value={a.id}>{a.title} ({a.mcq_count} MCQs, {a.coding_count} Coding)</option>
                ))}
              </select>
            </div>

            <div>
              <label className="login-label">Link Expiry Duration</label>
              <select 
                className="login-input" 
                value={expiryDays} 
                onChange={e => setExpiryDays(e.target.value)}
                style={{ cursor: 'pointer' }}
                disabled={loading}
              >
                <option value="24">24 hours</option>
                <option value="48">48 hours</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: '10px' }} disabled={loading}>
              {loading ? 'Dispatching...' : 'Dispatch Email Invite'}
            </button>
          </form>
        </div>
      )}

      {/* Tab CONTENT: Bulk Upload CSV */}
      {activeTab === 'bulk' && (
        <div className="glass-card p-6" style={{ maxWidth: '720px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 16px 0' }}>
            <Upload size={20} style={{ color: 'var(--primary)' }} />
            Bulk Import Candidate List
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0 0 24px 0', lineHeight: '1.4' }}>
            Paste comma-separated rows below in the format: <strong>Name, Email</strong>. We will automatically register the candidates and dispatch assessment links.
          </p>

          <form onSubmit={handleBulkUpload} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label className="login-label">Select Assessment for Bulk Import</label>
              <select 
                className="login-input" 
                value={bulkSelectedAssessment} 
                onChange={e => setBulkSelectedAssessment(e.target.value)} 
                required
                style={{ cursor: 'pointer' }}
                disabled={loading}
              >
                <option value="">-- Choose Assessment Template --</option>
                {assessments.map(a => (
                  <option key={a.id} value={a.id}>{a.title} ({a.mcq_count} MCQs, {a.coding_count} Coding)</option>
                ))}
              </select>
            </div>

            <div>
              <label className="login-label">CSV Data Rows</label>
              <textarea 
                className="login-input" 
                rows="6" 
                placeholder="Ex:&#10;Siddharth Roy, siddharth@example.com&#10;Neha Sharma, neha@example.com"
                value={csvContent}
                onChange={e => setCsvContent(e.target.value)}
                style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}
                required
                disabled={loading}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={loading}>
              {loading ? 'Processing Bulk Import...' : 'Start Bulk Import'}
            </button>
          </form>
        </div>
      )}

      {/* Tab CONTENT: Track Expiry & Status */}
      {activeTab === 'track' && (
        <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
            <h4 style={{ margin: '0', fontWeight: '700' }}>Live Delivery Log</h4>
            <button className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.8rem' }} onClick={fetchEmailLogs} disabled={loadingLogs}>
              <RefreshCw size={14} className={loadingLogs ? 'spin-animation' : ''} />
              Refresh
            </button>
          </div>
          
          {emailLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-secondary)' }}>
              <Mail size={48} style={{ margin: '0 auto 16px auto', opacity: 0.4 }} />
              <h4>No email logs found</h4>
              <p>Invitations sent to candidates will appear here for deliverability tracking.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="candidate-table" style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Recipient</th>
                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Subject</th>
                    <th style={{ padding: '16px 24px', textAlign: 'center', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</th>
                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Sent At</th>
                    <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Delivered At</th>
                    <th style={{ padding: '16px 24px', textAlign: 'center', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {emailLogs.map((log) => {
                    const style = getStatusStyle(log.status);
                    const isFailed = log.status === 'failed' || log.status === 'bounced';
                    return (
                      <tr key={log.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color 0.2s' }}>
                        <td style={{ padding: '16px 24px', fontWeight: '700', color: 'var(--text-primary)' }}>{log.recipient_email}</td>
                        <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                          <div style={{ fontWeight: '500', color: 'var(--text-primary)' }}>{log.subject}</div>
                          <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>Type: {log.type}</div>
                        </td>
                        <td style={{ padding: '16px 24px', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ 
                              padding: '4px 10px', 
                              borderRadius: '12px', 
                              fontSize: '0.78rem', 
                              fontWeight: '600', 
                              background: style.bg, 
                              color: style.color 
                            }}>{log.status}</span>
                            
                            {isFailed && log.error_message && (
                              <div 
                                style={{ position: 'relative', display: 'inline-block' }}
                                onMouseEnter={() => setHoveredLogId(log.id)}
                                onMouseLeave={() => setHoveredLogId(null)}
                              >
                                <AlertTriangle size={14} style={{ color: '#ef4444', cursor: 'help', display: 'block' }} />
                                {hoveredLogId === log.id && (
                                  <div style={{
                                    position: 'absolute',
                                    bottom: '100%',
                                    left: '50%',
                                    transform: 'translateX(-50%) translateY(-8px)',
                                    background: 'rgba(30, 41, 59, 0.95)',
                                    color: '#fff',
                                    padding: '8px 12px',
                                    borderRadius: '6px',
                                    fontSize: '0.75rem',
                                    whiteSpace: 'normal',
                                    minWidth: '220px',
                                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5)',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    zIndex: 100,
                                    textAlign: 'left',
                                    backdropFilter: 'blur(10px)',
                                    lineHeight: '1.4'
                                  }}>
                                    <strong>Error:</strong> {log.error_message}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          {log.status === 'pending' && log.next_retry_at && (
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                              Retry count: {log.retry_count || 0}/3
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{formatDate(log.sent_at)}</td>
                        <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{formatDate(log.delivered_at)}</td>
                        <td style={{ padding: '16px 24px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                            <button 
                              className="btn btn-secondary" 
                              style={{ padding: '4px 10px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              onClick={() => handleResend(log.id)}
                              disabled={resendingLogId === log.id}
                            >
                              {resendingLogId === log.id ? 'Resending...' : 'Resend'}
                            </button>
                            
                            {log.preview_url && (
                              <a 
                                href={log.preview_url} 
                                target="_blank" 
                                rel="noreferrer"
                                className="btn btn-outline" 
                                style={{ padding: '4px 8px', fontSize: '0.75rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <Eye size={12} />
                                View Ethereal
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add keyframe spinning helper in style tag if needed */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin-animation {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
