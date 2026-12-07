// isLoggedIn prop is passed from parent (AppCandidate / AppRecruiter)
// after server-side token verification, so this is always accurate.
// showSignOut: only true when user is verified AND NOT on the public landing page
export default function Navbar({ currentView, onViewChange, role = 'candidate', isLoggedIn = false, user = null }) {
  // On the public marketing/landing page, always show Sign In.
  // Sign Out only appears once user is in an authenticated dashboard view.
  const showSignOut = isLoggedIn && currentView !== 'home';

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (e) {
      // Ignore errors on logout
    }

    // Clear session-specific storage mechanisms, preserving persistent custom data (avatar)
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    sessionStorage.clear();

    // Redirect user to the correct Login page
    if (role === 'recruiter') {
      window.location.href = '/recruiter-login?msg=logout';
    } else {
      window.location.href = '/candidate-login?msg=logout';
    }
  };

  return (
    <nav className="navbar" style={{ borderBottom: '1px solid var(--border-color)' }}>
      <div className="container navbar-container">
        <a href="/" className="logo" style={{ fontSize: '1.4rem', fontWeight: '900', letterSpacing: '0.5px' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="url(#logoGrad)" />
            <path d="M2 17L12 22L22 17" stroke="url(#logoGrad)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2 12L12 17L22 12" stroke="url(#logoGrad)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <defs>
              <linearGradient id="logoGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ff8a00" />
                <stop offset="0.5" stopColor="#ff6b00" />
                <stop offset="1" stopColor="#ea580c" />
              </linearGradient>
            </defs>
          </svg>
          TALENT AI
        </a>

        <ul className="nav-links">
          {role === 'candidate' ? (
            currentView === 'home' ? (
              // Marketing Navbar for Landing Page
              <>
                <li><a href="#" className="nav-link" onClick={(e) => e.preventDefault()}>Features</a></li>
                <li><a href="#" className="nav-link" onClick={(e) => e.preventDefault()}>Pricing</a></li>
                <li><a href="#" className="nav-link" onClick={(e) => e.preventDefault()}>Blogs</a></li>
                <li><a href="#" className="nav-link" onClick={(e) => e.preventDefault()}>FAQ</a></li>
                <li><a href="#" className="nav-link" onClick={(e) => { e.preventDefault(); onViewChange('jobs'); }}>Career</a></li>
              </>
            ) : (
              // Job Seeker Dashboard Navbar (Opportunities Portal)
              <>
                <li>
                  <a
                    href="#"
                    className={`nav-link ${currentView === 'tracker' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); onViewChange('tracker'); }}
                  >
                    Application Tracker
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className={`nav-link ${currentView === 'jobs' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); onViewChange('jobs'); }}
                  >
                    Browse Jobs
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className={`nav-link ${currentView === 'interview' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); onViewChange('interview'); }}
                  >
                    AI Mock Interview
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className={`nav-link ${currentView === 'resume' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); onViewChange('resume'); }}
                  >
                    Resume Analyzer
                  </a>
                </li>
              </>
            )
          ) : (
            // Recruiter Portal Navbar
            <>
              <li>
                <a
                  href="#"
                  className={`nav-link ${currentView === 'pipeline' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); onViewChange('pipeline'); }}
                >
                  Applicant Pipeline
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className={`nav-link ${currentView === 'manage-jobs' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); onViewChange('manage-jobs'); }}
                >
                  Manage Jobs
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className={`nav-link ${currentView === 'assessments' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); onViewChange('assessments'); }}
                >
                  Candidate Assessments
                </a>
              </li>
            </>
          )}
        </ul>

        <div className="nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {isLoggedIn && user && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px', marginRight: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)' }}>{user.name}</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{user.email}</span>
            </div>
          )}
          {showSignOut ? (
            <button
              onClick={handleSignOut}
              className="btn btn-outline"
              style={{ padding: '6px 14px', fontSize: '0.85rem' }}
            >
              Sign Out
            </button>
          ) : (
            <a 
              href={role === 'recruiter' ? '/recruiter-login' : '/candidate-login'}
              className="btn btn-outline"
              style={{
                padding: '6px 14px',
                fontSize: '0.85rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              Sign In
            </a>
          )}
        </div>
      </div>
    </nav>
  );
}
