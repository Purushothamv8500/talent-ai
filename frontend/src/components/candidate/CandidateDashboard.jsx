import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Award, Play, CheckCircle2, ShieldAlert, Monitor } from 'lucide-react';
import { apiCall } from '../../utils/api';

export default function CandidateDashboard({ addToast }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const uProfile = await apiCall('/api/candidate/profile');
        setUser(uProfile);

        if (uProfile.assigned_assessment_id) {
          const assm = await apiCall('/api/candidate/assessment');
          setAssessment(assm);
        }
      } catch (err) {
        addToast(err.message || 'Error loading dashboard details', 'error');
        // If unauthorized, redirect
        if (err.message && err.message.includes('expired')) {
          localStorage.removeItem('user');
          navigate('/candidate/login');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [navigate]);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#060608',
        color: 'var(--text-primary)'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '3px solid rgba(255, 107, 0, 0.1)',
          borderTopColor: 'var(--primary)',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes spin { to { transform: rotate(360deg); } }
        `}} />
      </div>
    );
  }

  const isCompleted = user?.assessment_status === 'completed';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 50% 50%, #0e0e13 0%, #060608 100%)',
      color: 'var(--text-primary)',
      padding: '40px 24px',
      fontFamily: 'var(--font-sans)'
    }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        {/* Header */}
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '24px',
          marginBottom: '40px'
        }}>
          <div>
            <h1 style={{
              fontSize: '1.8rem',
              fontWeight: '800',
              margin: '0 0 6px 0',
              background: 'var(--grad-primary)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              TalentAI Candidate Hub
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.name || 'Candidate'}</strong> ({user?.email})
            </p>
          </div>
          <button
            onClick={async () => {
              try {
                await apiCall('/api/auth/logout', 'POST');
                localStorage.removeItem('user');
                addToast('Logged out successfully.', 'success');
                navigate('/candidate/login');
              } catch (e) {
                localStorage.removeItem('user');
                navigate('/candidate/login');
              }
            }}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 18px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '0.88rem',
              transition: 'all var(--transition-fast)'
            }}
            onMouseOver={e => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border-color)'}
          >
            Sign Out
          </button>
        </header>

        {/* Dashboard Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: '32px',
          alignItems: 'start'
        }}>
          {/* Main Card */}
          <div style={{
            background: 'var(--grad-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '32px',
            boxShadow: 'var(--glass-shadow)',
            backdropFilter: 'var(--glass-blur)'
          }}>
            {isCompleted ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <CheckCircle2 size={64} color="var(--success)" style={{ marginBottom: '16px' }} />
                <h2 style={{ fontSize: '1.75rem', fontWeight: '800', margin: '0 0 12px 0' }}>
                  Assessment Successfully Completed!
                </h2>
                <p style={{
                  color: 'var(--text-secondary)',
                  maxWidth: '560px',
                  margin: '0 auto 24px auto',
                  lineHeight: '1.6'
                }}>
                  Thank you for completing the evaluation. Your scores and responses have been logged and sent to the recruitment team. They will contact you shortly regarding the next stages of your application.
                </p>
                <button
                  onClick={() => navigate('/candidate/result')}
                  style={{
                    background: 'var(--grad-primary)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 28px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    boxShadow: 'var(--shadow-glow-accent)',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  View Performance Results
                </button>
              </div>
            ) : (
              <div>
                <span style={{
                  display: 'inline-flex',
                  padding: '4px 12px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(255, 107, 0, 0.1)',
                  color: 'var(--primary)',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '16px',
                  border: '1px solid rgba(255, 107, 0, 0.15)'
                }}>
                  Assigned Evaluation
                </span>

                <h2 style={{ fontSize: '2rem', fontWeight: '800', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>
                  {assessment?.title || (user?.assessment_type === 'communication' ? 'AI Communication Assessment' : 'General Screening Assessment')}
                </h2>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 32px 0', fontSize: '1.05rem', lineHeight: '1.5' }}>
                  {user?.assessment_type === 'communication'
                    ? 'This assessment evaluates your spoken English, fluency, confidence, and behavioral match using AI verbal evaluation. Please review the instructions below before commencing.'
                    : 'This assessment evaluates your technical, coding, and communication round competency. Please review the instructions below before commencing.'}
                </p>

                {/* Details list */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '20px',
                  marginBottom: '32px'
                }}>
                  <div style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px'
                  }}>
                    <Clock size={32} color="var(--primary)" />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Duration</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: '700' }}>{assessment?.duration_minutes || (user?.assessment_type === 'communication' ? 15 : 90)} Minutes</div>
                    </div>
                  </div>

                  <div style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px'
                  }}>
                    <Award size={32} color="var(--primary)" />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Sections</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: '700' }}>
                        {user?.assessment_type === 'communication'
                          ? '1 Speaking Round'
                          : `${assessment?.mcq_questions?.length || 30} MCQs + ${assessment?.coding_questions?.length || 2} Coding`}
                      </div>
                    </div>
                  </div>

                  <div style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px'
                  }}>
                    <Calendar size={32} color="var(--primary)" />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Valid Till</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: '700' }}>
                        {user?.assessment_link_expiry ? new Date(user.assessment_link_expiry).toLocaleDateString() : '7 Days'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Requirements info */}
                <div style={{
                  backgroundColor: 'rgba(249, 115, 22, 0.03)',
                  border: '1px solid rgba(249, 115, 22, 0.1)',
                  borderRadius: 'var(--radius-md)',
                  padding: '24px',
                  marginBottom: '32px'
                }}>
                  <h3 style={{
                    fontSize: '1rem',
                    fontWeight: '700',
                    margin: '0 0 12px 0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'var(--accent)'
                  }}>
                    <ShieldAlert size={18} />
                    Critical Exam Code of Conduct
                  </h3>
                  <ul style={{
                    margin: 0,
                    paddingLeft: '20px',
                    color: 'var(--text-secondary)',
                    fontSize: '0.92rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    lineHeight: '1.5'
                  }}>
                    <li>Ensure a stable internet connection. A disconnection during the test may lead to auto-submission.</li>
                    <li><strong>Strict Anti-Cheat Policy:</strong> Switching browser tabs, minimizing the browser, or opening developer options is tracked. Exceeding warning limits will result in automatic submission.</li>
                    <li>The coding section features a full IDE editor supporting code completion. Do not copy paste external code.</li>
                    <li>Make sure your microphone is working and enabled for the speaking (communication round) section.</li>
                  </ul>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <button
                    onClick={() => navigate('/candidate/instructions')}
                    style={{
                      background: 'var(--grad-primary)',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      padding: '14px 28px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      fontSize: '0.95rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: 'var(--shadow-glow-accent)',
                      transition: 'all var(--transition-fast)'
                    }}
                  >
                    <Play size={18} />
                    Begin Setup & Instructions
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
