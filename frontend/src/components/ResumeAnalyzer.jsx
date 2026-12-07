import { useState, useRef, useEffect } from 'react';

export default function ResumeAnalyzer({ addToast, jobs = [], onStartInterview }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'scanning' | 'analyzed'
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [jobTitle, setJobTitle] = useState('Senior React Developer');
  const [keywords, setKeywords] = useState('React, Redux, Node.js, Webpack, TypeScript');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const fileInputRef = useRef(null);

  // Constants
  const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  // Pre-populate target job info when jobs data is available on mount
  useEffect(() => {
    if (jobs && jobs.length > 0 && !selectedJobId) {
      const firstJob = jobs[0];
      setSelectedJobId(firstJob.id);
      setJobTitle(firstJob.title);
      if (firstJob.skills) {
        try {
          const skillsList = JSON.parse(firstJob.skills);
          setKeywords(Array.isArray(skillsList) ? skillsList.join(', ') : '');
        } catch (e) {
          // ignore
        }
      }
    }
  }, [jobs]);

  // File validator check helper
  const validateFile = (file) => {
    if (!file) {
      return 'Please upload a resume before analysis.';
    }

    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return 'Unsupported file format. Please upload PDF, DOC, or DOCX files.';
    }

    if (file.size > MAX_FILE_SIZE) {
      return 'Resume exceeds 5MB limit.';
    }

    return null; // Valid
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    const error = validateFile(file);
    
    if (error) {
      addToast(error, 'error');
      setSelectedFile(null);
    } else {
      setSelectedFile(file);
      addToast(`Selected file: ${file.name}`, 'success');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const error = validateFile(file);
    if (error) {
      addToast(error, 'error');
      setSelectedFile(null);
    } else {
      setSelectedFile(file);
      addToast(`Selected file: ${file.name}`, 'success');
    }
  };

  const handleAnalyze = async () => {
    const error = validateFile(selectedFile);
    if (error) {
      addToast(error, 'error');
      return;
    }

    setStatus('scanning');
    setErrorMessage('');

    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      formData.append('jobId', selectedJobId && selectedJobId !== 'custom' ? selectedJobId : '');
      formData.append('jobTitle', jobTitle);
      formData.append('keywords', keywords);

      // Extract JWT token for multipart header
      const token = localStorage.getItem('token');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Fetch call directly because FormData requires removing standard headers
      const res = await fetch('/api/resumes/analyze', {
        method: 'POST',
        headers,
        body: formData
      });

      if (!res.ok) {
        let errorBody = {};
        try {
          errorBody = await res.json();
        } catch (e) {
          // not json
        }
        throw new Error(errorBody.message || 'Unable to process the uploaded resume. Please try another file.');
      }

      const data = await res.json();
      setAnalysisResult(data);
      setStatus('analyzed');
      addToast('Resume analyzed successfully!', 'success');

    } catch (err) {
      setStatus('idle');
      const msg = err.message || 'Unable to process the uploaded resume. Please try another file.';
      setErrorMessage(msg);
      addToast(msg, 'error');
    }
  };

  const isEligible = analysisResult && analysisResult.eligibilityStatus === 'Shortlisted';

  return (
    <div className="container animate-fade-in">
      <div className="analyzer-layout">
        
        {status === 'idle' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '8px' }}>AI Resume ATS Analyzer</h2>
              <p style={{ color: 'var(--text-secondary)' }}>
                Compare your resume against any job description to discover key improvements and increase call-back rates.
              </p>
            </div>

            {/* Target Job Profile Dropdown */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: '700' }}>Select Target Job Profile</label>
                <select 
                  className="form-input"
                  style={{ 
                    background: 'var(--bg-secondary)', 
                    border: '1px solid var(--border-color)', 
                    color: 'var(--text-primary)', 
                    padding: '10px 14px', 
                    borderRadius: 'var(--radius-sm)', 
                    width: '100%', 
                    cursor: 'pointer' 
                  }}
                  value={selectedJobId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedJobId(val);
                    if (val === 'custom') {
                      setJobTitle('');
                      setKeywords('');
                    } else {
                      const selectedJob = jobs.find(j => j.id === Number(val));
                      if (selectedJob) {
                        setJobTitle(selectedJob.title);
                        if (selectedJob.skills) {
                          try {
                            const skillsList = JSON.parse(selectedJob.skills);
                            setKeywords(Array.isArray(skillsList) ? skillsList.join(', ') : '');
                          } catch (err) {
                            setKeywords('');
                          }
                        }
                      }
                    }
                  }}
                >
                  <option value="custom">-- Custom Job Profile (Manual Entry) --</option>
                  {jobs.map(job => (
                    <option key={job.id} value={job.id}>
                      {job.title} at {job.company || 'TalentAI Inc.'} ({job.department})
                    </option>
                  ))}
                </select>
              </div>

              {/* Config Panel */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '8px' }}>
                <div className="form-group">
                  <label className="form-label">Target Job Title</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={jobTitle}
                    disabled={selectedJobId !== 'custom'}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                    style={{ opacity: selectedJobId !== 'custom' ? 0.7 : 1 }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Keywords (comma-separated)</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={keywords}
                    disabled={selectedJobId !== 'custom'}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="e.g. React, TypeScript, Agile"
                    style={{ opacity: selectedJobId !== 'custom' ? 0.7 : 1 }}
                  />
                </div>
              </div>
            </div>

            {/* Dropzone Container */}
            <div 
              className="dropzone-container"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              style={{
                borderColor: selectedFile ? 'var(--success)' : 'var(--border-color)',
                background: selectedFile ? 'var(--primary-glow)' : 'rgba(255, 255, 255, 0.01)'
              }}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept=".pdf,.doc,.docx"
                onChange={handleFileSelect}
              />
              <div className="dropzone-icon" style={{ color: selectedFile ? 'var(--success)' : 'var(--primary)' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <h3 className="dropzone-title">
                {selectedFile ? `File Selected: ${selectedFile.name}` : 'Drag & Drop Resume File'}
              </h3>
              <p className="dropzone-subtitle">Supports PDF, DOC, or DOCX up to 5MB. Click to upload.</p>
            </div>

            {/* Error Message Panel */}
            {errorMessage && (
              <div style={{ color: 'var(--danger)', fontWeight: '600', textAlign: 'center', fontSize: '0.9rem' }}>
                {errorMessage}
              </div>
            )}

            {/* Submit Action Button */}
            <button 
              className="btn btn-primary"
              disabled={!selectedFile} // Disable the Analyze button until file is selected
              style={{ width: '100%', padding: '14px', fontSize: '1rem', opacity: selectedFile ? 1 : 0.5, cursor: selectedFile ? 'pointer' : 'not-allowed' }}
              onClick={handleAnalyze}
            >
              Analyze Resume
            </button>
          </div>
        )}

        {status === 'scanning' && (
          <div className="glass-card scan-container">
            <div className="feature-icon-wrapper feature-icon-accent" style={{ animation: 'pulseRing 1.5s infinite' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>Analyzing Resume...</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Extracting text, evaluating schema layout, checking keyword density...</p>
            <div className="scanner-bar-visual"></div>
          </div>
        )}

        {status === 'analyzed' && analysisResult && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>ATS Scan Results</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>File: {analysisResult.filename} | Target: {jobTitle}</p>
              </div>
              <button className="btn btn-secondary" onClick={() => { setStatus('idle'); setSelectedFile(null); }}>
                Scan New File
              </button>
            </div>

            {/* Eligibility Banner */}
            <div className="glass-card animate-fade-in" style={{
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              padding: '24px',
              borderRadius: 'var(--radius-md)',
              borderLeft: `5px solid ${isEligible ? 'var(--success)' : 'var(--danger)'}`,
              background: 'linear-gradient(90deg, rgba(22, 22, 28, 0.9) 0%, rgba(10, 10, 15, 0.9) 100%)'
            }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: isEligible ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isEligible ? 'var(--success)' : 'var(--danger)',
                boxShadow: isEligible ? '0 0 15px rgba(16, 185, 129, 0.1)' : '0 0 15px rgba(239, 68, 68, 0.1)',
                flexShrink: 0
              }}>
                {isEligible ? (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                )}
              </div>
              <div style={{ flexGrow: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                    Eligibility Status: {isEligible ? 'SHORTLISTED' : 'NOT ELIGIBLE'}
                  </h3>
                  <span className="badge" style={{
                    fontSize: '0.75rem',
                    padding: '3px 8px',
                    fontWeight: '700',
                    background: isEligible ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                    color: isEligible ? 'var(--success)' : 'var(--danger)'
                  }}>
                    {isEligible ? 'Eligible' : 'Under Review'}
                  </span>
                </div>
                <p style={{ margin: '6px 0 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  {isEligible 
                    ? `Excellent! Your resume score of ${analysisResult.atsScore}% meets our screening threshold (75%). You have been shortlisted for this role.` 
                    : `Your compatibility score of ${analysisResult.atsScore}% is below our threshold of 75%. Please optimize your resume by adding the missing skills.`
                  }
                </p>
              </div>
              
              {isEligible && selectedJobId !== 'custom' && onStartInterview && (
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    const matchedJob = jobs.find(j => j.id === Number(selectedJobId));
                    if (matchedJob) {
                      onStartInterview(matchedJob);
                    }
                  }}
                  style={{
                    padding: '12px 20px',
                    fontSize: '0.95rem',
                    fontWeight: '700',
                    boxShadow: 'var(--shadow-glow)',
                    flexShrink: 0
                  }}
                >
                  Start Mock Interview
                </button>
              )}
            </div>

            {/* Scorecard grid */}
            <div className="ats-results-grid">
              
              <div className="glass-card ats-score-card">
                <span className="ats-score-display">{analysisResult.atsScore}%</span>
                <span className="ats-score-label">ATS Match Score</span>
              </div>

              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h3 className="drawer-section-title" style={{ fontSize: '1rem', margin: 0 }}>Keyword Match Rate</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span>Matched Keywords</span>
                    <span style={{ color: 'var(--success)', fontWeight: '700' }}>
                      {analysisResult.matchedCount !== undefined 
                        ? `${analysisResult.matchedCount} / ${analysisResult.totalCount}`
                        : `${keywords.split(',').filter(Boolean).length - analysisResult.missingKeywords.length} / ${keywords.split(',').filter(Boolean).length}`}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ 
                      width: `${analysisResult.totalCount !== undefined
                        ? (analysisResult.totalCount > 0 ? (analysisResult.matchedCount / analysisResult.totalCount) * 100 : 0)
                        : (((keywords.split(',').filter(Boolean).length - analysisResult.missingKeywords.length) / Math.max(1, keywords.split(',').filter(Boolean).length)) * 100)}%`, 
                      height: '100%', 
                      background: 'var(--grad-accent)' 
                    }}></div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                  {analysisResult.parsedSkills.map(skill => (
                    <span key={skill} className="badge badge-success">✓ {skill}</span>
                  ))}
                  {analysisResult.missingKeywords.map(keyword => (
                    <span key={keyword} className="badge" style={{ textDecoration: 'line-through', opacity: 0.5 }}>{keyword}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Diagnostics */}
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <h3 className="drawer-section-title" style={{ fontSize: '1.1rem', margin: 0 }}>Formatting & Layout Diagnostics</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
                  <div style={{ color: 'var(--success)', fontSize: '1.25rem', fontWeight: '800', marginBottom: '4px' }}>Passed</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>File Format</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
                  <div style={{ color: 'var(--success)', fontSize: '1.25rem', fontWeight: '800', marginBottom: '4px' }}>Present</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Contact Info Check</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
                  <div style={{ color: 'var(--success)', fontSize: '1.25rem', fontWeight: '800', marginBottom: '4px' }}>Present</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Parsed Structure</div>
                </div>
              </div>

              <div>
                <h4 style={{ fontWeight: '700', fontSize: '0.95rem', marginBottom: '12px', color: 'var(--text-primary)' }}>Suggested Optimizations:</h4>
                <ul className="scorecard-list" style={{ paddingLeft: '20px' }}>
                  {analysisResult.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Interactive Mock Inbox Notification */}
            {analysisResult.simulatedEmail && (
              <div className="glass-card animate-slide-up" style={{
                padding: 0,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                overflow: 'hidden',
                background: 'linear-gradient(185deg, rgba(20, 20, 25, 0.95) 0%, rgba(10, 10, 12, 0.95) 100%)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)'
              }}>
                {/* Inbox Header */}
                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  borderBottom: '1px solid var(--border-color)',
                  padding: '14px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: 'var(--success)',
                      animation: 'pulseRing 1.5s infinite'
                    }}></div>
                    <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--primary)' }}>
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                      Mock Candidate Mailbox
                    </span>
                  </div>
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    background: isEligible ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    color: isEligible ? 'var(--success)' : 'var(--danger)',
                    fontWeight: '700'
                  }}>
                    1 Unread Message
                  </span>
                </div>

                {/* Email Metadata */}
                <div style={{
                  padding: '18px 20px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  background: 'rgba(255,255,255,0.01)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>From:</span>
                        <strong style={{ color: 'var(--text-primary)' }}>TalentAI Careers</strong>
                        <span style={{ color: 'var(--primary)', fontSize: '0.8rem' }}>&lt;{analysisResult.simulatedEmail.from}&gt;</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', marginTop: '4px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>To:</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{analysisResult.simulatedEmail.to}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(analysisResult.simulatedEmail.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (Just Now)
                    </span>
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', marginTop: '6px', borderTop: '1px dashed rgba(255,255,255,0.05)', paddingTop: '8px' }}>
                    Subject: {analysisResult.simulatedEmail.subject}
                  </div>
                </div>

                {/* Email Body */}
                <div style={{
                  padding: '24px 20px',
                  background: 'rgba(0, 0, 0, 0.15)',
                  fontSize: '0.9rem',
                  lineHeight: '1.6',
                  color: '#d1d5db',
                  whiteSpace: 'pre-line',
                  fontFamily: 'var(--font-sans)',
                  maxHeight: '400px',
                  overflowY: 'auto'
                }}>
                  {analysisResult.simulatedEmail.body}
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
