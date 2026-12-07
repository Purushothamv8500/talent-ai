import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import RecruiterDashboard from './components/RecruiterDashboard';
import { apiCall, autoLogin } from './utils/api';

export default function AppRecruiter() {
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [userData, setUserData] = useState({ name: 'Sarah Wilson', email: 'sarah@hireai.com', role: 'Recruiter' });

  // Toast notifications state
  const [toasts, setToasts] = useState([]);

  // Add toast helper
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);

    // Auto-remove toast after 4 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Fetch jobs from database on mount
  const fetchJobs = async () => {
    setLoadingJobs(true);
    try {
      const data = await apiCall('/api/jobs');
      // Handle both paginated object { data: [...] } and raw array responses
      const jobsList = data && data.data ? data.data : (Array.isArray(data) ? data : []);
      setJobs(jobsList);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingJobs(false);
    }
  };

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(true);

  useEffect(() => {
    const verifyAuth = async () => {
      try {
        const user = await apiCall('/api/auth/me');
        if (user.role === 'candidate') {
          const type = user.assessment_type || 'technical';
          const roundId = user.assigned_assessment_id || 'demo';
          window.location.href = `/candidate/${type}/${roundId}`;
          return;
        }
        if (user.role !== 'recruiter') {
          window.location.href = '/recruiter-login?role=recruiter';
          return;
        }
        setUserData({ name: user.name || 'Sarah Wilson', email: user.email || 'sarah@hireai.com', role: 'Recruiter' });
        setIsAuthenticated(true);
        fetchJobs();
      } catch (err) {
        localStorage.removeItem('user');
        window.location.href = '/recruiter-login?role=recruiter';
      } finally {
        setIsAuthenticating(false);
      }
    };
    verifyAuth();
  }, []);

  const handleAddJob = (newJob) => {
    // Instantly append new job to active state
    setJobs(prev => [newJob, ...prev]);
    addToast('Job posted successfully!', 'success');
  };

  const handleDeleteJob = (jobId) => {
    setJobs(prev => prev.filter(j => j.id !== jobId));
  };

  // View switching is managed by React Router paths

  if (isAuthenticating) {
    return (
      <div className="recruiter-theme" style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#090d16',
        color: '#f8fafc',
        gap: '16px',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{
          width: '32px',
          height: '32px',
          border: '3px solid rgba(255,255,255,0.05)',
          borderTopColor: '#38bdf8',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <span style={{ fontSize: '0.85rem', fontWeight: '600', letterSpacing: '0.5px', color: '#94a3b8' }}>Verifying session...</span>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="recruiter-theme" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', position: 'relative' }}>
      {/* GLOBAL TOAST ALERTS */}
      <div style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        maxWidth: '350px'
      }}>
        {toasts.map(toast => (
          <div
            key={toast.id}
            className="animate-fade-in"
            style={{
              padding: '12px 24px',
              borderRadius: 'var(--radius-md)',
              background: toast.type === 'success'
                ? 'rgba(16, 185, 129, 0.92)'
                : toast.type === 'error'
                  ? 'rgba(239, 68, 68, 0.92)'
                  : 'rgba(31, 41, 55, 0.92)',
              border: `1px solid ${toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : 'var(--border-color)'}`,
              color: '#ffffff',
              fontWeight: '600',
              fontSize: '0.9rem',
              boxShadow: 'var(--glass-shadow)',
              backdropFilter: 'var(--glass-blur)',
              WebkitBackdropFilter: 'var(--glass-blur)',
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
      </div>

      {/* RECRUITER TOP NAVIGATION REMOVED IN FAVOR OF SIDEBAR */}

      <main style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
        <Routes>
          <Route path="/dashboard/*" element={
            <RecruiterDashboard
              jobs={jobs}
              onAddJob={handleAddJob}
              onDeleteJob={handleDeleteJob}
              addToast={addToast}
              fetchJobs={fetchJobs}
              userData={userData}
            />
          } />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>

    </div>
  );
}
