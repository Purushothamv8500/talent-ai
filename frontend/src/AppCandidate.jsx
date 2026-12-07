import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { apiCall } from './utils/api';

// Candidate components

import CandidateDashboard from './components/candidate/CandidateDashboard';
import AssessmentInstructions from './components/candidate/AssessmentInstructions';
import MCQAssessment from './components/candidate/MCQAssessment';
import CodingAssessment from './components/candidate/CodingAssessment';
import CommunicationAssessment from './components/candidate/CommunicationAssessment';
import AssessmentResult from './components/candidate/AssessmentResult';

/**
 * Proctoring and Authentication Wrapper Component
 */
function ProtectedCandidateRoute({ children, addToast }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [warningsCount, setWarningsCount] = useState(0); // display only
  const warningsRef = useRef(0); // always-current count for handlers
  const autoSubmittingRef = useRef(false); // prevent double submit
  const [showProctorWarning, setShowProctorWarning] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userData = await apiCall('/api/candidate/profile');
        if (userData.role !== 'candidate') {
          window.location.href = '/candidate-login';
          return;
        }

        // Initialize warnings from DB if present
        if (userData.warnings_count !== undefined) {
          warningsRef.current = Number(userData.warnings_count);
          setWarningsCount(Math.min(Number(userData.warnings_count), 3));
        }

        setUser(userData);
      } catch (err) {
        localStorage.removeItem('user');
        window.location.href = '/candidate-login';
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [location.pathname, navigate]);

  // Tab switching / Fullscreen / Proctoring validation
  useEffect(() => {
    if (loading || !user || user.assessment_status === 'completed') return;

    // Only proctor during actual assessments, not on dashboard, instructions, or results
    const activeTestRoutes = [
      '/candidate/assessment',
      '/candidate/coding',
      '/candidate/communication'
    ];

    if (!activeTestRoutes.includes(location.pathname)) return;

    const handleViolation = async (typeLabel) => {
      // Prevent double-triggering if already auto-submitting
      if (autoSubmittingRef.current) return;

      // Increment using ref so handler always sees the latest value
      warningsRef.current += 1;
      const currentWarnings = warningsRef.current;

      // Cap display at 3
      setWarningsCount(Math.min(currentWarnings, 3));
      setShowProctorWarning(true);

      if (currentWarnings >= 3) {
        // Mark as auto-submitting so no further violations are processed
        autoSubmittingRef.current = true;
        setShowProctorWarning(false);
        addToast('3 proctoring violations! Auto-submitting your assessment now.', 'error');

        try {
          await apiCall('/api/candidate/log-warning', 'POST', {
            assessment_id: user.assigned_assessment_id,
            status: 'auto_submitted',
            warnings_count: currentWarnings
          });
          await apiCall('/api/candidate/submit', 'POST', {
            assessment_id: user.assigned_assessment_id
          });
        } catch (e) {
          console.error('Error auto-submitting after violations:', e);
        }

        navigate('/candidate/complete', { replace: true });
      } else {
        addToast(`⚠️ Warning ${currentWarnings}/3: ${typeLabel}. On the 3rd warning, your exam will be auto-submitted.`, 'error');

        try {
          await apiCall('/api/candidate/log-warning', 'POST', {
            assessment_id: user.assigned_assessment_id,
            status: 'started',
            warnings_count: currentWarnings
          });
        } catch (e) {
          console.error('Error logging proctor warning:', e);
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) handleViolation('Tab switched or window hidden');
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && activeTestRoutes.includes(location.pathname)) {
        handleViolation('Exited fullscreen mode');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
    // Only re-run if user/loading/pathname changes — NOT warningsCount (we use ref for that)
  }, [loading, user, location.pathname, navigate, addToast]);

  const handleResumeExam = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen request rejected:", err);
    }
    setShowProctorWarning(false);
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#ffffff',
        color: '#0f172a'
      }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e2e8f0',
            borderTopColor: '#ff6b00',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }} />
          <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { to { transform: rotate(360deg); } }` }} />
          <span style={{ fontSize: '0.9rem', color: '#64748b', fontFamily: 'Inter, sans-serif' }}>Verifying session...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}

      {/* Proctoring Warning Overlay Modal */}
      {showProctorWarning && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(6, 6, 8, 0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          backdropFilter: 'blur(10px)',
          fontFamily: 'var(--font-sans)',
          padding: '24px'
        }}>
          <div style={{
            background: 'var(--grad-card)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-lg)',
            padding: '40px',
            maxWidth: '520px',
            textAlign: 'center',
            boxShadow: '0 0 40px rgba(239, 68, 68, 0.15)'
          }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              background: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              marginBottom: '20px'
            }}>
              <ShieldAlert size={32} />
            </div>

            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', margin: '0 0 12px 0', color: '#f87171' }}>
              Security Protocol Alert
            </h3>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.98rem', lineHeight: '1.6', margin: '0 0 28px 0' }}>
              You have switched browser tabs, minimized the assessment window, or exited fullscreen mode. This violates the candidate exam terms.
              <br /><br />
              <strong>Warning: {warningsCount} of 3</strong>
              <br />
              On the 3rd infraction, your assessment will be submitted automatically in its current state.
            </p>

            <button
              onClick={handleResumeExam}
              style={{
                background: '#ef4444',
                color: '#ffffff',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                padding: '12px 24px',
                fontWeight: '700',
                fontSize: '0.9rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.2)'
              }}
            >
              Re-enter Fullscreen & Resume
            </button>
          </div>
        </div>
      )}
    </>
  );
}


export default function AppCandidate() {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', position: 'relative' }}>

      {/* Toast Alert System */}
      <div style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        zIndex: 999999,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        maxWidth: '350px'
      }}>
        {toasts.map(toast => (
          <div
            key={toast.id}
            style={{
              padding: '12px 24px',
              borderRadius: 'var(--radius-md)',
              background: toast.type === 'success' ? 'rgba(16, 185, 129, 0.92)' : toast.type === 'error' ? 'rgba(239, 68, 68, 0.92)' : 'rgba(245, 158, 11, 0.92)',
              border: `1px solid ${toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : '#f59e0b'}`,
              color: '#ffffff',
              fontWeight: '600',
              fontSize: '0.9rem',
              boxShadow: 'var(--glass-shadow)',
              backdropFilter: 'var(--glass-blur)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              animation: 'slideUp 0.3s forwards'
            }}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'rgba(255,255,255,0.7)',
                cursor: 'pointer',
                fontSize: '1.1rem',
                lineHeight: '1',
                padding: '0 4px'
              }}
            >
              &times;
            </button>
          </div>
        ))}
        <style dangerouslySetInnerHTML={{
          __html: `
          @keyframes slideUp {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}} />
      </div>

      <main style={{ flex: '1 0 auto' }}>
        <BrowserRouter>
          <Routes>
            {/* Protected Candidate Routes */}
            <Route path="/candidate/dashboard" element={
              <ProtectedCandidateRoute addToast={addToast}>
                <CandidateDashboard addToast={addToast} />
              </ProtectedCandidateRoute>
            } />
            <Route path="/candidate/instructions" element={
              <ProtectedCandidateRoute addToast={addToast}>
                <AssessmentInstructions addToast={addToast} />
              </ProtectedCandidateRoute>
            } />
            <Route path="/candidate/assessment" element={
              <ProtectedCandidateRoute addToast={addToast}>
                <MCQAssessment addToast={addToast} />
              </ProtectedCandidateRoute>
            } />
            <Route path="/candidate/coding" element={
              <ProtectedCandidateRoute addToast={addToast}>
                <CodingAssessment addToast={addToast} />
              </ProtectedCandidateRoute>
            } />
            <Route path="/candidate/communication" element={
              <ProtectedCandidateRoute addToast={addToast}>
                <CommunicationAssessment addToast={addToast} />
              </ProtectedCandidateRoute>
            } />
            <Route path="/candidate/complete" element={
              <ProtectedCandidateRoute addToast={addToast}>
                <AssessmentResult addToast={addToast} />
              </ProtectedCandidateRoute>
            } />
            {/* Legacy result route — redirect to completion page */}
            <Route path="/candidate/result" element={
              <ProtectedCandidateRoute addToast={addToast}>
                <AssessmentResult addToast={addToast} />
              </ProtectedCandidateRoute>
            } />

            {/* Default Catch-All */}
            <Route path="*" element={<Navigate to="/candidate/instructions" replace />} />
          </Routes>
        </BrowserRouter>
      </main>
    </div>
  );
}
