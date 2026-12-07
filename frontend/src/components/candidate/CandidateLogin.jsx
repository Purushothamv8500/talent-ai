import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, ChevronRight, AlertCircle, KeyRound, Clock } from 'lucide-react';
import { apiCall } from '../../utils/api';

// ─── Inline "Exam Already Taken / Credentials Expired" screen ────────────────
// Removed ExamTakenScreen as per user request

// ─── Main Login Component ─────────────────────────────────────────────────────
export default function CandidateLogin({ addToast, onLoginSuccess }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Check if already logged in
  React.useEffect(() => {
    const checkActiveSession = async () => {
      try {
        const userProfile = await apiCall('/api/candidate/profile');
        if (userProfile && userProfile.role === 'candidate') {
          navigate('/candidate/instructions', { replace: true });
        }
      } catch (e) {
        // Not logged in — show login form
      }
    };
    checkActiveSession();
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const data = await apiCall('/api/candidate/login', 'POST', { email, password });

      localStorage.setItem('user', JSON.stringify(data.user));
      addToast('Welcome to your assessment platform! Logging in...', 'success');

      if (onLoginSuccess) {
        onLoginSuccess(data.user);
      }

      setTimeout(() => {
        navigate('/candidate/instructions');
      }, 1000);
    } catch (err) {
      const msg = err.message || '';
      setError(msg || 'Login failed. Please check your credentials.');
      addToast(msg || 'Login failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Removed ExamTakenScreen return block

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      background: 'radial-gradient(circle at 50% 50%, #111116 0%, #060608 100%)',
      padding: '24px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '460px',
        background: 'var(--grad-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '40px',
        boxShadow: 'var(--glass-shadow)',
        backdropFilter: 'var(--glass-blur)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Glow decorative effect */}
        <div style={{
          position: 'absolute',
          top: '-150px',
          right: '-150px',
          width: '300px',
          height: '300px',
          background: 'radial-gradient(circle, rgba(255, 107, 0, 0.08) 0%, transparent 70%)',
          pointerEvents: 'none'
        }}></div>

        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            background: 'rgba(255, 107, 0, 0.1)',
            border: '1px solid rgba(255, 107, 0, 0.2)',
            color: 'var(--primary)',
            marginBottom: '16px',
            boxShadow: 'var(--shadow-glow)'
          }}>
            <Shield size={32} />
          </div>
          <h2 style={{
            fontSize: '1.75rem',
            fontWeight: '800',
            color: 'var(--text-primary)',
            margin: '0 0 8px 0',
            letterSpacing: '-0.025em'
          }}>
            Candidate Console
          </h2>
          <p style={{
            fontSize: '0.95rem',
            color: 'var(--text-secondary)',
            margin: 0
          }}>
            Enter assessment credentials provided in your invitation email
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.8rem',
              fontWeight: '700',
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '8px'
            }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center'
              }}>
                <Mail size={18} />
              </span>
              <input
                type="email"
                placeholder="candidate@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  backgroundColor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px 16px 14px 48px',
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  transition: 'all var(--transition-fast)'
                }}
                onFocus={e => {
                  e.target.style.borderColor = 'var(--primary)';
                  e.target.style.boxShadow = 'var(--shadow-glow)';
                }}
                onBlur={e => {
                  e.target.style.borderColor = 'var(--border-color)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>
          </div>

          <div>
            <label style={{
              display: 'block',
              fontSize: '0.8rem',
              fontWeight: '700',
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '8px'
            }}>
              Temporary Password
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center'
              }}>
                <Lock size={18} />
              </span>
              <input
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  backgroundColor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px 16px 14px 48px',
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  transition: 'all var(--transition-fast)'
                }}
                onFocus={e => {
                  e.target.style.borderColor = 'var(--primary)';
                  e.target.style.boxShadow = 'var(--shadow-glow)';
                }}
                onBlur={e => {
                  e.target.style.borderColor = 'var(--border-color)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>
          </div>

          {error && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px 16px',
              fontSize: '0.88rem',
              color: '#f87171',
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
              background: 'var(--grad-primary)',
              color: '#ffffff',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              padding: '14px 24px',
              fontSize: '0.95rem',
              fontWeight: '700',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all var(--transition-fast)',
              boxShadow: 'var(--shadow-glow-accent)',
              opacity: isSubmitting ? 0.8 : 1
            }}
          >
            {isSubmitting ? 'Verifying access...' : 'Proceed to Assessment'}
            <ChevronRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
