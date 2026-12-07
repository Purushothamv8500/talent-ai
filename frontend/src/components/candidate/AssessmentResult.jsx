import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Mail, LogOut, Shield, Clock } from 'lucide-react';

export default function AssessmentResult({ addToast }) {
  const navigate = useNavigate();

  // Auto-logout after 2 minutes if user sits idle
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.removeItem('user');
    }, 120000);
    return () => clearTimeout(timer);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    // Exit fullscreen if active so the browser returns to normal
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(err => console.log(err));
    }
    // Attempt to close the tab, otherwise redirect to the landing page
    window.close();
    window.location.href = '/';
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfeff 50%, #f0f9ff 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      {/* Decorative background blobs */}
      <div style={{
        position: 'fixed', top: '-10%', right: '-5%',
        width: '400px', height: '400px',
        background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0
      }} />
      <div style={{
        position: 'fixed', bottom: '-10%', left: '-5%',
        width: '500px', height: '500px',
        background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0
      }} />

      <div style={{
        position: 'relative',
        zIndex: 1,
        width: '100%',
        maxWidth: '560px',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '24px',
        padding: '52px 48px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04)',
        textAlign: 'center'
      }}>

        {/* Success badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '88px',
          height: '88px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(16,185,129,0.15) 0%, rgba(5,150,105,0.1) 100%)',
          border: '2px solid rgba(16,185,129,0.25)',
          marginBottom: '28px',
          animation: 'successPulse 2s ease-in-out infinite'
        }}>
          <CheckCircle2 size={44} color="#059669" strokeWidth={2} />
        </div>

        {/* Celebration label */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'rgba(16,185,129,0.08)',
          border: '1px solid rgba(16,185,129,0.2)',
          borderRadius: '9999px',
          padding: '4px 14px',
          fontSize: '0.75rem',
          fontWeight: '700',
          color: '#059669',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          marginBottom: '20px'
        }}>
          <Shield size={12} />
          Assessment Complete
        </div>

        <h1 style={{
          fontSize: '2rem',
          fontWeight: '900',
          color: '#0f172a',
          margin: '0 0 16px 0',
          letterSpacing: '-0.025em',
          lineHeight: '1.2'
        }}>
          Thank You for Completing Your Assessment!
        </h1>

        <p style={{
          fontSize: '1rem',
          color: '#475569',
          lineHeight: '1.7',
          margin: '0 0 36px 0',
          maxWidth: '440px',
          marginLeft: 'auto',
          marginRight: 'auto'
        }}>
          Your responses have been securely submitted and recorded. Our hiring team will review your assessment results and will get back to you shortly.
        </p>

        {/* Info cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '16px',
          marginBottom: '36px'
        }}>
          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '20px 16px',
            textAlign: 'center'
          }}>
            <Mail size={24} color="#3b82f6" style={{ marginBottom: '8px' }} />
            <div style={{ fontSize: '0.8rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
              Next Steps
            </div>
            <div style={{ fontSize: '0.88rem', color: '#475569', lineHeight: '1.4' }}>
              You will receive an email with further updates from our team
            </div>
          </div>

          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '20px 16px',
            textAlign: 'center'
          }}>
            <Clock size={24} color="#8b5cf6" style={{ marginBottom: '8px' }} />
            <div style={{ fontSize: '0.8rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
              Review Timeline
            </div>
            <div style={{ fontSize: '0.88rem', color: '#475569', lineHeight: '1.4' }}>
              Our team typically reviews submissions within 2–3 business days
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ borderTop: '1px solid #e2e8f0', marginBottom: '28px' }} />

        <p style={{
          fontSize: '0.85rem',
          color: '#94a3b8',
          marginBottom: '20px',
          lineHeight: '1.5'
        }}>
          You may now close this window or click below to exit the assessment portal.
        </p>

        <button
          onClick={handleLogout}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '12px',
            padding: '14px 32px',
            fontSize: '0.92rem',
            fontWeight: '700',
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: '0 4px 16px rgba(15,23,42,0.2)'
          }}
          onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(15,23,42,0.25)'; }}
          onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(15,23,42,0.2)'; }}
        >
          <LogOut size={16} />
          Exit Assessment Portal
        </button>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes successPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(16,185,129,0.15); }
          50% { box-shadow: 0 0 0 12px rgba(16,185,129,0); }
        }
      ` }} />
    </div>
  );
}
