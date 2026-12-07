import { useState } from 'react';
import './Hero.css';

export default function Hero({ onViewChange, onSearch }) {
  const [searchText, setSearchText] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchText.trim();
    if (query) {
      if (onSearch) onSearch(query);
      else onViewChange('jobs');
    } else {
      onViewChange('jobs');
    }
  };

  const navigateToJobs = (e) => {
    e.preventDefault();
    onViewChange('jobs');
  };

  return (
    <div className="hero-light-container animate-fade-in">

      {/* Navigation */}
      <nav className="hero-light-nav">
        <div className="hero-logo">
          <div className="hero-logo-icon">T</div>
          <div className="hero-logo-text">
            <span className="hero-logo-title">TalentAI</span>
            <span className="hero-logo-subtitle">AI-Powered Screening Platform</span>
          </div>
        </div>



        <div className="hero-nav-actions">
          <a href="/candidate-login" className="hero-btn-login">Login</a>
          <button className="hero-btn-demo" onClick={navigateToJobs}>Book a Demo</button>
          <a href="/candidate-login" className="hero-btn-start">Get Started Free</a>
        </div>
      </nav>

      {/* Main Content */}
      <main className="hero-main">
        {/* Left Column */}
        <div className="hero-left">

          <div className="hero-badge">
            <span className="hero-badge-icon">✨</span>
            The Future of Hiring is AI-Powered
          </div>

          <h1 className="hero-title">
            Transform Hiring<br />
            with <span className="hero-title-gradient">AI Intelligence</span>
          </h1>

          <p className="hero-description">
            Automate candidate screening, interviews, and<br />
            hiring decisions with our next-generation<br />
            AI platform.
          </p>

          <div className="hero-cta-group">
            <a href="/candidate-login" className="hero-btn-primary" style={{ textDecoration: 'none' }}>
              Get Started Free
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </a>
            <button className="hero-btn-secondary" onClick={navigateToJobs}>
              Schedule Demo
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            </button>
          </div>


        </div>

        {/* Right Column */}
        <div className="hero-right">
          <div className="hero-image-container">
            <img src="/hero-bg.png" alt="Landscape" className="hero-bg-image" />

            <div className="hero-glass-card">
              <h2 className="hero-glass-title">AI Agents for Every Step of Your Hiring Journey</h2>

              <div className="hero-steps-container">
                <div className="hero-steps-line"></div>

                <div className="hero-step">
                  <div className="hero-step-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                  </div>
                  <div className="hero-step-title">Sourcing</div>
                  <div className="hero-step-desc">Find the right candidates</div>
                </div>

                <div className="hero-step">
                  <div className="hero-step-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                  </div>
                  <div className="hero-step-title">Screening</div>
                  <div className="hero-step-desc">AI-powered candidate evaluation</div>
                </div>

                <div className="hero-step">
                  <div className="hero-step-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect><line x1="7" y1="2" x2="7" y2="22"></line><line x1="17" y1="2" x2="17" y2="22"></line><line x1="2" y1="12" x2="22" y2="12"></line><line x1="2" y1="7" x2="7" y2="7"></line><line x1="2" y1="17" x2="7" y2="17"></line><line x1="17" y1="17" x2="22" y2="17"></line><line x1="17" y1="7" x2="22" y2="7"></line></svg>
                  </div>
                  <div className="hero-step-title">Interviewing</div>
                  <div className="hero-step-desc">Intelligent interview automation</div>
                </div>

                <div className="hero-step">
                  <div className="hero-step-icon" style={{ background: '#4f46e5', color: 'white' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  </div>
                  <div className="hero-step-title">Hiring</div>
                  <div className="hero-step-desc">Make data-driven hiring decisions</div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </main>

    </div>
  );
}
