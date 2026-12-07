import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, ShieldAlert, Mic, MicOff, CheckSquare, AlertTriangle, ArrowRight, ArrowLeft, Video, VideoOff } from 'lucide-react';
import { apiCall } from '../../utils/api';

export default function AssessmentInstructions({ addToast }) {
  const navigate = useNavigate();
  const [agreed, setAgreed] = useState(false);
  const [micStatus, setMicStatus] = useState('unchecked'); // unchecked | checking | granted | denied
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mediaStream, setMediaStream] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    const fetchAssessment = async () => {
      try {
        const assm = await apiCall('/api/candidate/assessment');
        setAssessment(assm);
      } catch (err) {
        addToast(err.message || 'Error loading assessment rules', 'error');
        navigate('/candidate/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchAssessment();
  }, [navigate]);

  useEffect(() => {
    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [mediaStream]);

  useEffect(() => {
    if (mediaStream && videoRef.current) {
      videoRef.current.srcObject = mediaStream;
    }
  }, [mediaStream]);

  const testMediaDevices = async () => {
    setMicStatus('checking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      setMediaStream(stream);
      setMicStatus('granted');
      addToast('Camera & Microphone hardware verified!', 'success');
    } catch (err) {
      console.error(err);
      setMicStatus('denied');
      addToast('Failed to access camera/microphone. Please enable permissions in browser settings.', 'error');
    }
  };

  const handleStartExam = async () => {
    if (!agreed) {
      addToast('Please agree to the assessment guidelines to proceed.', 'error');
      return;
    }
    if (micStatus !== 'granted') {
      addToast('Please verify your camera and microphone hardware configuration first.', 'error');
      return;
    }

    // Stop instructions stream before entering exam
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
    }

    try {
      // Enter Fullscreen Mode
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (fsErr) {
      console.warn("Fullscreen request rejected:", fsErr);
    }

    try {
      // Determine destination
      let destination = '/candidate/assessment'; // default
      let isResume = false;

      if (assessment.id === 'communication') {
        destination = '/candidate/communication';
      } else if (assessment.attempt) {
        const { mcqStartedAt, codingStartedAt, communicationStartedAt } = assessment.attempt;
        if (communicationStartedAt) {
          destination = '/candidate/communication';
          isResume = true;
        } else if (codingStartedAt) {
          destination = '/candidate/coding';
          isResume = true;
        } else if (mcqStartedAt) {
          destination = '/candidate/assessment';
          isResume = true;
        }
      }

      if (!isResume) {
        // Create fresh assessment attempt log in backend (only if not resuming)
        await apiCall('/api/candidate/log-warning', 'POST', {
          assessment_id: assessment.id,
          status: 'started',
          warnings_count: 0
        });
        addToast('Starting assessment. Best of luck!', 'success');
      } else {
        addToast('Resuming assessment session...', 'info');
      }

      navigate(destination);
    } catch (e) {
      console.error(e);
      // Fallback transition
      if (assessment?.id === 'communication') {
        navigate('/candidate/communication');
      } else {
        navigate('/candidate/assessment');
      }
    }
  };

  if (loading) {
    return (
      <div className="assessment-light-theme" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#ffffff',
        color: '#0f172a'
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          border: '4px solid #e2e8f0',
          borderTopColor: '#ff6b00',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
        <style dangerouslySetInnerHTML={{__html: `@keyframes spin { to { transform: rotate(360deg); } }`}} />
      </div>
    );
  }

  return (
    <div className="assessment-light-theme" style={{
      minHeight: '100vh',
      background: 'var(--bg-primary, #f8fafc)',
      color: 'var(--text-primary, #0f172a)',
      padding: '40px 24px',
      fontFamily: 'var(--font-sans)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '1050px',
        background: 'var(--bg-panel, #ffffff)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '40px',
        boxShadow: 'var(--shadow-lg)'
      }}>
        {/* Title / Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(255, 107, 0, 0.1)',
            color: 'var(--primary)'
          }}>
            <ClipboardList size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>Assessment Setup & Rules</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Confirm your system settings and exam rules before beginning
            </p>
          </div>
        </div>

        {/* Two-Column split body */}
        <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap' }}>
          {/* Left Column: Instructions (Hardware Verification, Security, Consent, Actions) */}
          <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Hardware Permissions Block */}
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '24px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '700', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
                <Video size={18} color="var(--primary)" />
                Hardware Verification
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '0 0 20px 0', lineHeight: '1.5' }}>
                The assessment rounds require webcam and microphone access. Please test and grant browser camera and microphone permissions before launching.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <button
                    onClick={testMediaDevices}
                    disabled={micStatus === 'checking'}
                    style={{
                      background: micStatus === 'granted' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(0,0,0,0.04)',
                      border: `1px solid ${micStatus === 'granted' ? '#10b981' : 'var(--border-color)'}`,
                      color: micStatus === 'granted' ? '#10b981' : 'var(--text-primary)',
                      borderRadius: 'var(--radius-md)',
                      padding: '12px 20px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: '0.9rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'all var(--transition-fast)'
                    }}
                  >
                    {micStatus === 'granted' ? <Video size={18} /> : micStatus === 'denied' ? <VideoOff size={18} /> : <Video size={18} />}
                    {micStatus === 'unchecked' && 'Test Camera & Microphone'}
                    {micStatus === 'checking' && 'Requesting Permissions...'}
                    {micStatus === 'granted' && 'Camera & Mic Verified ✓'}
                    {micStatus === 'denied' && 'Permissions Blocked ✗'}
                  </button>

                  {micStatus === 'denied' && (
                    <span style={{ color: 'var(--danger)', fontSize: '0.85rem', fontWeight: '600' }}>
                      Please check browser permission settings next to the URL bar and reload.
                    </span>
                  )}
                </div>

                {micStatus === 'granted' && mediaStream && (
                  <div style={{
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    border: '2px solid var(--primary)',
                    width: '100%',
                    maxWidth: '320px',
                    height: '240px',
                    backgroundColor: '#000',
                    boxShadow: 'var(--shadow-glow)'
                  }}>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Security Warning */}
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.05)',
              border: '1px solid rgba(239, 68, 68, 0.15)',
              borderRadius: 'var(--radius-md)',
              padding: '20px',
              display: 'flex',
              gap: '12px',
              alignItems: 'start'
            }}>
              <ShieldAlert size={24} color="var(--danger)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.95rem', fontWeight: '700', color: '#ef4444' }}>Proctoring Alert</h4>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  We enforce high security. If you focus-out, change tabs, or exit fullscreen mode, a warning popup will display. On the <strong>3rd infraction</strong>, your assessment session will end immediately and auto-submit.
                </p>
              </div>
            </div>

            {/* Consent Checkbox */}
            <div>
              <label style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                cursor: 'pointer',
                fontSize: '0.92rem',
                color: 'var(--text-primary)',
                lineHeight: '1.5'
              }}>
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={e => setAgreed(e.target.checked)}
                  style={{
                    marginTop: '4px',
                    accentColor: 'var(--primary)',
                    width: '18px',
                    height: '18px'
                  }}
                />
                <span>
                  I understand and agree to the rules and security protocols. I verify that I will complete this test individually and without AI help or browser lookups.
                </span>
              </label>
            </div>

            {/* Action Buttons */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '24px',
              marginTop: '16px'
            }}>
              <button
                onClick={() => navigate('/candidate/dashboard')}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 24px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.9rem'
                }}
              >
                <ArrowLeft size={16} />
                Back
              </button>

              <button
                onClick={handleStartExam}
                disabled={!agreed || micStatus !== 'granted'}
                style={{
                  background: (agreed && micStatus === 'granted') ? 'var(--grad-primary)' : 'rgba(0,0,0,0.03)',
                  border: 'none',
                  color: (agreed && micStatus === 'granted') ? '#ffffff' : 'var(--text-muted)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px 28px',
                  cursor: (agreed && micStatus === 'granted') ? 'pointer' : 'not-allowed',
                  fontWeight: '700',
                  fontSize: '0.95rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: (agreed && micStatus === 'granted') ? 'var(--shadow-glow-accent)' : 'none',
                  transition: 'all var(--transition-fast)'
                }}
              >
                {assessment?.attempt && (assessment.attempt.mcqStartedAt || assessment.attempt.codingStartedAt || assessment.attempt.communicationStartedAt)
                  ? 'Resume Assessment'
                  : 'Start Assessment'}
                <ArrowRight size={18} />
              </button>
            </div>
            
          </div>

          {/* Right Column: About this exam (Assessment Structure & timing) */}
          <div style={{
            flex: '0 0 380px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 8px 0', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
              About This Exam
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {assessment?.id === 'communication' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Round 1
                  </span>
                  <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                    AI Communication Round
                  </span>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                    Qualitative verbal responses speaking directly to qualitative situational and behavioral questions.
                  </p>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Round 1
                    </span>
                    <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Technical MCQs
                    </span>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                      Multiple-choice questions testing technical skills in Python, AI/ML, and SQL.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Round 2
                    </span>
                    <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      2 Coding Questions
                    </span>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                      Write algorithms in Monaco Editor. Easy & Medium level tasks compiled against test cases.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Round 3
                    </span>
                    <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Communication Round
                    </span>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                      Qualitative verbal responses speaking directly to qualitative situational questions.
                    </p>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '4px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Total Time Limit
                </span>
                <span style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {assessment?.duration_minutes || 90} Minutes
                </span>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                  The timer runs continuously once started. Plan your time accordingly across sections.
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
