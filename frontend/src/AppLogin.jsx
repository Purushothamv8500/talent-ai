import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, Link, useSearchParams } from 'react-router-dom';
import { autoLogin, apiCall } from './utils/api';
import { User, Mail, Building2, Briefcase, Lock, Eye, EyeOff } from 'lucide-react';
import './AppLogin.css';

// Toast Notifications Context/State (Shared across views)
function useToasts() {
  const [toasts, setToasts] = useState([]);
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };
  return { toasts, setToasts, addToast };
}

// ---- Subcomponents ---- //

function LoginView({ addToast }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showLogoutMsg, setShowLogoutMsg] = useState(searchParams.get('msg') === 'logout');

  useEffect(() => {
    if (searchParams.get('msg') === 'logout') {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('msg');
      setSearchParams(newParams, { replace: true });
    }
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();

  // Handle mock Google sign in (Moved to SignupView per user request)

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, rememberMe })
      });
      const data = await res.json();

      if (res.status === 403 && data.code === 'EMAIL_UNVERIFIED') {
        navigate('/verify-email');
        return;
      }

      if (!res.ok) throw new Error(data.message || 'Login failed');

      localStorage.setItem('user', JSON.stringify(data.user));
      addToast('Login successful! Redirecting...', 'success');

      setTimeout(() => {
        if (data.user.role === 'recruiter') {
          window.location.href = '/recruiter.html';
        } else if (data.user.role === 'candidate') {
          window.location.href = '/index.html';
        } else {
          window.location.href = '/recruiter-login';
        }
      }, 200);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-card">
      <h2 className="login-card-title">Welcome Back</h2>
      <p className="login-card-subtitle">Sign in to your TalentAI account</p>

      {showLogoutMsg && (
        <div style={{ background: '#dcfce7', color: '#166534', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.9rem' }}>
          You have been signed out successfully.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="login-form-group">
          <label className="login-label">Email Address</label>
          <div className="login-input-wrapper">
            <Mail size={18} className="login-input-icon" />
            <input type="email" className="login-input" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>

        <div className="login-form-group">
          <label className="login-label">Password</label>
          <div className="login-input-wrapper">
            <Lock size={18} className="login-input-icon" />
            <input type={showPassword ? 'text' : 'password'} className="login-input" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required />
            <button type="button" className="login-input-action" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="login-options">
          <label className="login-checkbox-wrapper">
            <input type="checkbox" className="login-checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} />
            <span className="login-checkbox-label">Remember me</span>
          </label>
          <Link to="/forgot-password" className="login-forgot-link">Forgot Password?</Link>
        </div>

        {error && <div className="login-error">{error}</div>}

        <button type="submit" className="login-btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="login-footer-text" style={{ marginTop: '12px' }}>
        Are you a candidate? <a href="/candidate-login" className="login-footer-link">Go to Candidate Portal</a>
      </div>
    </div>
  );
}

function SignupView({ addToast }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState('recruiter'); // 'recruiter' only
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Extra fields
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [currentRole, setCurrentRole] = useState('');
  const [experience, setExperience] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Password strength logic
  const getPasswordStrength = (pw) => {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };

  const strength = getPasswordStrength(password);
  const strengthLabels = ['Weak', 'Weak', 'Medium', 'Strong', 'Strong', 'Very Strong'];
  const strengthColors = ['#e2e8f0', '#ef4444', '#f59e0b', '#10b981', '#10b981', '#059669'];



  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setIsSubmitting(false);
      return;
    }
    if (strength < 5) {
      setError('Please use a stronger password (min 8 chars, upper, lower, number, special).');
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role, company, jobTitle, currentRole, experience })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Registration failed');

      addToast('Account created successfully! Please sign in.', 'success');

      setTimeout(() => {
        navigate('/recruiter-login');
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-card signup-card">
      <h2 className="login-card-title">Create Account</h2>
      <p className="login-card-subtitle">Sign up for a TalentAI account</p>

      {/* Role selection tabs removed - Recruiter only */}

      <form onSubmit={handleSubmit}>
        <div className="signup-grid">
          <div className="login-form-group">
            <label className="login-label">Full Name</label>
            <div className="login-input-wrapper">
              <User size={18} className="login-input-icon" />
              <input type="text" className="login-input" placeholder="Enter your name" value={name} onChange={e => setName(e.target.value)} required />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Email Address</label>
            <div className="login-input-wrapper">
              <Mail size={18} className="login-input-icon" />
              <input type="email" className="login-input" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Company Name</label>
            <div className="login-input-wrapper">
              <Building2 size={18} className="login-input-icon" />
              <input type="text" className="login-input" placeholder="Your company" value={company} onChange={e => setCompany(e.target.value)} required />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Job Title</label>
            <div className="login-input-wrapper">
              <Briefcase size={18} className="login-input-icon" />
              <input type="text" className="login-input" placeholder="e.g. HR Manager" value={jobTitle} onChange={e => setJobTitle(e.target.value)} required />
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Password</label>
            <div className="login-input-wrapper" style={{ marginBottom: '8px' }}>
              <Lock size={18} className="login-input-icon" />
              <input type={showPassword ? 'text' : 'password'} className="login-input" placeholder="Create a strong password" value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" className="login-input-action" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {password && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem' }}>
                <div style={{ flex: 1, height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(strength / 5) * 100}%`, background: strengthColors[strength], transition: 'all 0.3s' }}></div>
                </div>
                <span style={{ color: strengthColors[strength], fontWeight: 600 }}>{strengthLabels[strength]}</span>
              </div>
            )}
          </div>

          <div className="login-form-group">
            <label className="login-label">Confirm Password</label>
            <div className="login-input-wrapper">
              <Lock size={18} className="login-input-icon" />
              <input type={showConfirmPassword ? 'text' : 'password'} className="login-input" placeholder="Confirm your password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
              <button type="button" className="login-input-action" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        {error && <div className="login-error">{error}</div>}

        <button type="submit" className="login-btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <div className="login-footer-text" style={{ marginTop: '24px' }}>
        Already have an account? <Link to="/recruiter-login" className="login-footer-link">Sign in</Link>
      </div>
    </div>
  );
}

function VerifyEmailView({ addToast }) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState(token ? 'verifying' : 'pending');
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      })
        .then(res => res.json().then(data => ({ res, data })))
        .then(({ res, data }) => {
          if (!res.ok) throw new Error(data.message);
          setStatus('success');
        })
        .catch(err => {
          setStatus('error');
          setError(err.message);
        });
    }
  }, [token]);

  return (
    <div className="login-card" style={{ textAlign: 'center' }}>
      {status === 'pending' && (
        <>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>✉️</div>
          <h2 className="login-card-title">Verify Your Email Address</h2>
          <p className="login-card-subtitle" style={{ marginBottom: '24px' }}>
            We've sent a verification link to your email. Please verify your account before signing in.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="login-btn-primary" onClick={() => window.open('https://mail.google.com', '_blank')}>Open Email App</button>
            <button className="login-btn-social" onClick={() => addToast('Verification email resent', 'success')}>Resend Verification Email</button>
          </div>
        </>
      )}

      {status === 'verifying' && (
        <>
          <h2 className="login-card-title">Verifying...</h2>
          <p className="login-card-subtitle">Please wait while we verify your email address.</p>
        </>
      )}

      {status === 'success' && (
        <>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>✅</div>
          <h2 className="login-card-title">Email Verified Successfully</h2>
          <p className="login-card-subtitle" style={{ marginBottom: '24px' }}>Your account is now active and ready to use.</p>
          <Link to="/recruiter-login" className="login-btn-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>Continue to Sign In</Link>
        </>
      )}

      {status === 'error' && (
        <>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>❌</div>
          <h2 className="login-card-title">Verification Failed</h2>
          <div className="login-error" style={{ marginBottom: '24px' }}>{error}</div>
          <button className="login-btn-social" onClick={() => addToast('Verification email resent', 'success')}>Resend Verification Email</button>
        </>
      )}
    </div>
  );
}

function ForgotPasswordView({ addToast }) {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (res.ok) {
        setSuccess(true);
      }
    } catch (err) {
      addToast('Failed to send reset link', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="login-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📬</div>
        <h2 className="login-card-title">Check your email</h2>
        <p className="login-card-subtitle">If an account exists, a password reset link has been sent.</p>
        <Link to="/recruiter-login" className="login-btn-social" style={{ marginTop: '24px', display: 'inline-block', textDecoration: 'none' }}>Return to Sign In</Link>
      </div>
    );
  }

  return (
    <div className="login-card">
      <h2 className="login-card-title">Reset Password</h2>
      <p className="login-card-subtitle">Enter your email and we'll send you a reset link.</p>

      <form onSubmit={handleSubmit}>
        <div className="login-form-group">
          <label className="login-label">Email Address</label>
          <div className="login-input-wrapper">
            <Mail size={18} className="login-input-icon" />
            <input type="email" className="login-input" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>
        <button type="submit" className="login-btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
      <div className="login-footer-text" style={{ marginTop: '24px', textAlign: 'center' }}>
        <Link to="/recruiter-login" className="login-footer-link">Back to Sign In</Link>
      </div>
    </div>
  );
}

function ResetPasswordView({ addToast }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!token) {
    return <Navigate to="/recruiter-login" />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      addToast('Password changed successfully. Please sign in again.', 'success');
      navigate('/recruiter-login');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-card">
      <h2 className="login-card-title">Set New Password</h2>
      <p className="login-card-subtitle">Please enter a new strong password.</p>

      <form onSubmit={handleSubmit}>
        <div className="login-form-group">
          <label className="login-label">New Password</label>
          <div className="login-input-wrapper">
            <Lock size={18} className="login-input-icon" />
            <input type={showPassword ? 'text' : 'password'} className="login-input" placeholder="Enter new password" value={password} onChange={e => setPassword(e.target.value)} required />
            <button type="button" className="login-input-action" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <div className="login-form-group">
          <label className="login-label">Confirm Password</label>
          <div className="login-input-wrapper">
            <Lock size={18} className="login-input-icon" />
            <input type={showPassword ? 'text' : 'password'} className="login-input" placeholder="Confirm new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
          </div>
        </div>

        {error && <div className="login-error">{error}</div>}

        <button type="submit" className="login-btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Updating...' : 'Reset Password'}
        </button>
      </form>
    </div>
  );
}

function UnauthorizedView() {
  return (
    <div className="login-card" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⛔</div>
      <h2 className="login-card-title">Access Denied</h2>
      <p className="login-card-subtitle" style={{ marginBottom: '24px' }}>You do not have permission to access this page.</p>
      <Link to="/recruiter-login" className="login-btn-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>Return to Sign In</Link>
    </div>
  );
}

function AcceptInvitationView({ addToast }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accountExists, setAccountExists] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Missing invitation token.');
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const res = await fetch(`/api/company/team/invitations/${token}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Invalid or expired invitation.');
        setInvitation(data);
        setAccountExists(data.accountExists || false);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!accountExists) {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    setError('');

    try {
      const body = accountExists ? { password } : { name, password };
      const res = await fetch(`/api/company/team/invitations/${token}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to accept invitation.');

      localStorage.setItem('user', JSON.stringify(data.user));
      addToast('Successfully joined the team! Redirecting to dashboard...', 'success');

      setTimeout(() => {
        window.location.href = '/recruiter.html';
      }, 200);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 24px', textAlign: 'center' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#38bdf8', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
        <p style={{ color: 'var(--text-secondary)' }}>Verifying invitation details...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="login-card" style={{ textAlign: 'center', padding: '40px 32px' }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⚠️</div>
        <h2 className="login-card-title">Invitation Error</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: 1.5 }}>{error}</p>
        <button onClick={() => navigate('/recruiter-login')} className="login-btn-primary" style={{ border: 'none', padding: '12px 24px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' }}>
          Back to Login
        </button>
      </div>
    );
  }

  return (
    <div className="login-card">
      <h2 className="login-card-title">Accept Invitation</h2>
      <p className="login-card-subtitle" style={{ marginBottom: '24px' }}>
        You have been invited to join <strong>{invitation.companyRef?.name}</strong> as an <strong>{invitation.role}</strong>.
      </p>

      {error && <div style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fee2e2', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.875rem' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        {!accountExists ? (
          <>
            <div className="login-form-group">
              <label className="login-label">Full Name</label>
              <div className="login-input-wrapper">
                <User size={18} className="login-input-icon" />
                <input type="text" className="login-input" placeholder="Alice Recruiter" value={name} onChange={e => setName(e.target.value)} required />
              </div>
            </div>
            <div className="login-form-group">
              <label className="login-label">Email Address</label>
              <div className="login-input-wrapper">
                <Mail size={18} className="login-input-icon" />
                <input type="email" className="login-input" value={invitation.email} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
              </div>
            </div>
            <div className="login-form-group">
              <label className="login-label">Set Password</label>
              <div className="login-input-wrapper">
                <Lock size={18} className="login-input-icon" />
                <input type={showPassword ? 'text' : 'password'} className="login-input" placeholder="Create password" value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" className="login-input-action" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="login-form-group">
              <label className="login-label">Confirm Password</label>
              <div className="login-input-wrapper">
                <Lock size={18} className="login-input-icon" />
                <input type={showPassword ? 'text' : 'password'} className="login-input" placeholder="Confirm password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
              </div>
            </div>
          </>
        ) : (
          <>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '16px', marginBottom: '20px', fontSize: '0.85rem', color: '#1e40af', lineHeight: 1.5, textAlign: 'left' }}>
              An account with your email <strong>{invitation.email}</strong> already exists. Please verify your password to accept the invitation and link your account.
            </div>
            <div className="login-form-group">
              <label className="login-label">Enter Password</label>
              <div className="login-input-wrapper">
                <Lock size={18} className="login-input-icon" />
                <input type={showPassword ? 'text' : 'password'} className="login-input" placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" className="login-input-action" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </>
        )}

        <button type="submit" className="login-btn-primary" disabled={submitting} style={{ border: 'none', width: '100%', padding: '14px', borderRadius: '10px', fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer', transition: 'background 0.2s', marginTop: '16px' }}>
          {submitting ? 'Accepting Invitation...' : 'Accept Invitation & Continue'}
        </button>
      </form>
    </div>
  );
}

// ---- Main Component ---- //

export default function AppLogin() {
  const { toasts, setToasts, addToast } = useToasts();

  return (
    <div className="login-light-container animate-fade-in">

      {/* GLOBAL TOAST ALERTS */}
      <div style={{ position: 'fixed', top: '24px', right: '24px', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '350px' }}>
        {toasts.map(toast => (
          <div key={toast.id} className="animate-fade-in" style={{ padding: '12px 24px', borderRadius: 'var(--radius-md)', background: toast.type === 'success' ? 'rgba(16, 185, 129, 0.92)' : 'rgba(239, 68, 68, 0.92)', border: `1px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}`, color: '#ffffff', fontWeight: '600', fontSize: '0.9rem', boxShadow: 'var(--glass-shadow)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', animation: 'slideUp 0.3s forwards' }}>
            <span>{toast.message}</span>
            <button onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', fontSize: '1.1rem' }}>&times;</button>
          </div>
        ))}
      </div>

      <div className="login-left">
        <div className="login-top-label">AI-Powered Quality Assurance</div>
        <h1 className="login-title">
          AI Screening<br />
          Platform for<br />
          Smarter Hiring
        </h1>
        <p className="login-subtitle">
          Automate candidate screening with AI agents. Evaluate, rank and shortlist the best talent faster and fairly.
        </p>

        <div className="login-features">
          <div className="login-feature">
            <div className="login-feature-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"></path><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
            </div>
            <div className="login-feature-text">
              <h4>AI-Powered Screening</h4>
              <p>Intelligent evaluation using advanced AI agents</p>
            </div>
          </div>
          {/* Omitted other features for brevity while maintaining layout */}
        </div>

        <div className="login-stats">
          <div className="login-stat"><div className="login-stat-value blue">10K+</div><div className="login-stat-label">Companies Trust Us</div></div>
          <div className="login-stat"><div className="login-stat-value blue">5M+</div><div className="login-stat-label">Candidates Screened</div></div>
        </div>
      </div>

      <div className="login-right">
        <Routes>
          <Route path="/recruiter-login" element={<LoginView addToast={addToast} />} />
          <Route path="/signup" element={<Navigate to="/recruiter-login" replace />} />
          <Route path="/verify-email" element={<VerifyEmailView addToast={addToast} />} />
          <Route path="/forgot-password" element={<ForgotPasswordView addToast={addToast} />} />
          <Route path="/reset-password" element={<ResetPasswordView addToast={addToast} />} />
          <Route path="/accept-invitation" element={<AcceptInvitationView addToast={addToast} />} />
          <Route path="/unauthorized" element={<UnauthorizedView />} />
          <Route path="*" element={<Navigate to="/recruiter-login" replace />} />
        </Routes>
      </div>

    </div>
  );
}
