import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import './AppLogin.css';

// We reuse some toast styling/logic for simplicity, or just a basic alert
function useToasts() {
  const [toasts, setToasts] = useState([]);
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };
  return { toasts, addToast };
}

export default function AppCandidateLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { toasts, addToast } = useToasts();
  const [searchParams] = useSearchParams();

  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/candidate/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Login failed');

      if (data.user.role !== 'candidate') {
        throw new Error('This portal is strictly for candidates. Recruiters please use the main login portal.');
      }

      localStorage.setItem('user', JSON.stringify(data.user));
      addToast('Login successful! Redirecting...', 'success');
      
      setTimeout(() => {
        window.location.href = '/index.html';
      }, 1000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="candidate-login-page" role="main">
      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast-notification ${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
      <div className="login-card-wrap">
        <aside className="login-left-panel">
          <span className="left-badge">TalentAI Screening</span>
          <div className="left-copy">
            <p className="greeting-text">Hello!</p>
            <p className="greeting-subtitle">Have a</p>
            <p className="greeting-highlight">GREAT DAY</p>
          </div>
          <p className="left-description">Welcome to TalentAI’s candidate screening portal — fast, secure, and built to deliver fair assessments.</p>
          <div className="left-statements">
            <div>
              <span className="bullet-dot"></span>
              <div>
                <strong>Fast candidate access</strong>
                <p>Use your invitation credentials to start immediately.</p>
              </div>
            </div>
            <div>
              <span className="bullet-dot"></span>
              <div>
                <strong>Secure assessment flow</strong>
                <p>All sessions are protected by encrypted authentication.</p>
              </div>
            </div>
          </div>
        </aside>

        <section className="login-right-panel">
          <div className="form-frame">
            <div className="brand-pill">TalentAI</div>
            <p className="brand-subtitle">Complete your assessments securely.</p>
            <h1 className="login-heading">Candidate Login</h1>

            {searchParams.get('msg') === 'logout' && (
              <div className="logout-alert" role="status">You have been signed out successfully.</div>
            )}

            <form onSubmit={handleSubmit} className="login-form" noValidate>
              <div className="field-group">
                <label htmlFor="email">Email Address</label>
                <div className="input-field">
                  <Mail size={18} className="input-icon" aria-hidden="true" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="field-group">
                <div className="label-row">
                  <label htmlFor="password">Password</label>
                  <button type="button" className="forgot-link" onClick={() => {}}>
                    Forgot Password?
                  </button>
                </div>
                <div className="input-field">
                  <Lock size={18} className="input-icon" aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                  <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-meta">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                  />
                  Remember Me
                </label>
              </div>

              {error && <div className="error-alert" role="alert">{error}</div>}

              <button type="submit" className="primary-btn" disabled={isSubmitting}>
                {isSubmitting ? (
                  <span className="btn-loading">
                    <span className="spinner" aria-hidden="true" />
                    Logging in...
                  </span>
                ) : (
                  'Login'
                )}
              </button>

              <div className="security-panel">
                <ShieldCheck size={16} className="shield-icon" aria-hidden="true" />
                <div>
                  <p>Secure Assessment Portal</p>
                  <span>Protected by encrypted authentication.</span>
                </div>
              </div>
            </form>

            <div className="login-footer">
              <p>Received an invitation email? Use the credentials provided to access your assessment.</p>
              <a href="#" className="support-link">Need Help? Contact Support</a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
