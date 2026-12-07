import React, { useState } from 'react';
import { FileText, Download, CheckCircle, Clock } from 'lucide-react';

export default function ReportsCenter({ addToast }) {
  const [reportType, setReportType] = useState('candidate'); // 'candidate' | 'communication' | 'technical' | 'coding' | 'funnel'
  const [loading, setLoading] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState('pdf'); // 'pdf' | 'excel' | 'csv'

  const handleExport = (format) => {
    setSelectedFormat(format);
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      addToast(`Downloaded ${reportType}_report.${format.toLowerCase()} successfully!`, 'success');
      
      // Simulate file download by creating a fake text file download in browser
      const content = `TalentAI ${reportType.toUpperCase()} Report\nGenerated: ${new Date().toLocaleString()}\n\nSample Data Row 1: Siddharth Roy - 88% Match\nSample Data Row 2: Neha Sharma - 94% Match\n\n© 2026 TalentAI.`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${reportType}_report.${format.toLowerCase()}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 1200);
  };

  const reports = [
    { id: 'candidate', title: 'Candidate Summary Report', desc: 'Detailed table of applicant demographics, current stages, ATS matches, and recruiter feedback.' },
    { id: 'communication', title: 'Communication Assessment Report', desc: 'Insights on fluency scores, grammar accuracy, confidence intervals, and conversational relevance ratings.' },
    { id: 'technical', title: 'Technical Assessment Report', desc: 'Aggregated analytics of candidate MCQ scores, question-by-question metrics, pass rates, and averages.' },
    { id: 'coding', title: 'Coding Round Report', desc: 'Coding scores, submission runtime analysis, syntax parsing results, and hidden test case completion ratios.' },
    { id: 'funnel', title: 'Recruitment Funnel Conversion Report', desc: 'Stage-by-stage drop-off analytics, average time-to-hire, offer acceptance ratios, and funnel progression metrics.' }
  ];

  return (
    <div className="reports-center">
      <div className="ac-header mb-8">
        <div>
          <h2>Analytics Reports Generator</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Configure, filter, and export comprehensive hiring analytics reports directly to PDF, Excel, or CSV formats.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '32px', alignItems: 'start' }}>
        
        {/* Report Types selector */}
        <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={20} style={{ color: 'var(--primary)' }} />
            Select Report Type
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {reports.map((rep) => (
              <button
                key={rep.id}
                onClick={() => setReportType(rep.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '16px',
                  borderRadius: '12px',
                  border: reportType === rep.id ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                  background: reportType === rep.id ? 'rgba(16, 185, 129, 0.05)' : 'var(--bg-panel)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                <span style={{ fontWeight: '700', fontSize: '0.95rem', color: reportType === rep.id ? 'var(--primary)' : 'var(--text-primary)' }}>{rep.title}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: '1.4' }}>{rep.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Configurations & Export actions */}
        <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', margin: '0 0 8px 0' }}>
            Configure and Export Report
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Filters & parameters</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label className="login-label">Date Range</label>
                  <select className="login-input" style={{ cursor: 'pointer' }}>
                    <option>Last 30 Days</option>
                    <option>Last 3 Months</option>
                    <option>Last 6 Months</option>
                    <option>Custom range...</option>
                  </select>
                </div>
                <div>
                  <label className="login-label">Target Position</label>
                  <select className="login-input" style={{ cursor: 'pointer' }}>
                    <option>All Active Positions</option>
                    <option>Senior Frontend Developer</option>
                    <option>Backend Go Engineer</option>
                    <option>AI Research Engineer</option>
                  </select>
                </div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: 0 }} />

            <div>
              <h4 style={{ margin: '0 0 16px 0', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Choose Export Format</h4>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                
                <button 
                  onClick={() => handleExport('PDF')}
                  className="btn btn-outline" 
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px', gap: '10px', height: 'auto', borderRadius: '16px' }}
                  disabled={loading}
                >
                  <div style={{ padding: '10px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
                    <FileText size={24} />
                  </div>
                  <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>Adobe PDF</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Best for print & sharing</span>
                </button>

                <button 
                  onClick={() => handleExport('Excel')}
                  className="btn btn-outline" 
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px', gap: '10px', height: 'auto', borderRadius: '16px' }}
                  disabled={loading}
                >
                  <div style={{ padding: '10px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                    <FileText size={24} />
                  </div>
                  <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>MS Excel</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>For deep cell calculations</span>
                </button>

                <button 
                  onClick={() => handleExport('CSV')}
                  className="btn btn-outline" 
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px', gap: '10px', height: 'auto', borderRadius: '16px' }}
                  disabled={loading}
                >
                  <div style={{ padding: '10px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                    <FileText size={24} />
                  </div>
                  <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>Raw CSV</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Simple database imports</span>
                </button>

              </div>
            </div>

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'center', padding: '10px', color: 'var(--primary)', fontWeight: '600' }}>
                <Clock className="spin-animation" size={20} />
                <span>Assembling database parameters and compiling document layout...</span>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
