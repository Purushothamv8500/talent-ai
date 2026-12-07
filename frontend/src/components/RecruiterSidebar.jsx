import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { apiCall } from '../utils/api';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  FileCode,
  Terminal,
  Mail,
  BarChart2,
  FileText,
  Settings,
  User,
  LogOut,
  X,
  BookOpen,
  ClipboardList,
  Briefcase,
  ChevronRight,
  Sparkles,
  Monitor,
  UserCheck
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', icon: BarChart2 },
      { id: 'reports', label: 'Reports', icon: FileText },
    ]
  },
  {
    label: 'Hiring',
    items: [
      { id: 'jobs', label: 'Jobs', icon: Briefcase },
      { id: 'candidates', label: 'Candidates', icon: Users },
      { id: 'invitations', label: 'Invitations', icon: Mail },
      { id: 'results', label: 'Assessment Results', icon: ClipboardList },
    ]
  },
  {
    label: 'Assessments',
    items: [
      { id: 'technical', label: 'Technical', icon: FileCode },
      { id: 'coding', label: 'Coding Round', icon: Terminal },
      { id: 'communication', label: 'Communication', icon: MessageSquare },
    ]
  },
  {
    label: 'Interviews',
    items: [
      { id: 'technical-interview', label: 'Technical Interview', icon: Monitor },
      { id: 'hr-interview', label: 'HR Interview', icon: UserCheck },
    ]
  },
  {
    label: 'Account',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'profile', label: 'Profile', icon: User },
    ]
  }
];

export default function RecruiterSidebar({ isOpen, onClose }) {
  const location = useLocation();
  const [company, setCompany] = useState(null);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        const data = await apiCall('/api/company/me');
        if (data) {
          setCompany(data);
        }
      } catch (e) {
        console.error('Error fetching company in sidebar:', e);
      }
    };
    fetchCompany();
  }, []);

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (e) { }
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    sessionStorage.clear();
    window.location.href = '/recruiter-login?msg=logout';
  };

  return (
    <>
      {/* Sidebar */}
      <div
        className={`recruiter-sidebar ${isOpen ? 'open' : ''}`}
        style={{
          minHeight: '100vh',
          flexShrink: 0,
          backgroundColor: '#0f172a',
          '--text-primary': '#f8fafc',
          '--text-secondary': '#94a3b8',
          '--text-muted': '#64748b',
          '--border-color': 'rgba(255,255,255,0.1)',
          color: '#f8fafc'
        }}
      >
        {/* Ambient glow */}
        <div style={{
          position: 'absolute', top: '-60px', left: '-40px',
          width: '220px', height: '220px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56,189,248,0.08) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        {/* Logo */}
        <div className="sidebar-logo">
          {company && company.logo && !logoError ? (
            <img 
              src={company.logo} 
              alt={company.name} 
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                objectFit: 'cover',
                flexShrink: 0,
                boxShadow: '0 4px 16px rgba(56,189,248,0.25)'
              }}
              onError={() => {
                setLogoError(true);
              }}
            />
          ) : (
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              background: 'var(--grad-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontWeight: '900', fontSize: '1rem',
              boxShadow: '0 4px 16px rgba(56,189,248,0.35)',
              flexShrink: 0
            }}>
              {company && company.name ? company.name.charAt(0) : 'T'}
            </div>
          )}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '1rem', fontWeight: '800', color: '#f1f5f9', lineHeight: 1 }}>
              {company ? company.name : 'TalentAI'}
            </div>
            <div style={{ fontSize: '0.6rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '2px' }}>Recruiter Console</div>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '4px',
            background: 'var(--primary-glow)', border: '1px solid rgba(56,189,248,0.2)',
            borderRadius: '6px', padding: '2px 6px'
          }}>
            <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--primary)' }} />
            <span style={{ fontSize: '0.6rem', color: 'var(--primary)', fontWeight: '700' }}>LIVE</span>
          </div>
          {onClose && (
            <button onClick={onClose} style={{
              background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
              color: '#94a3b8', width: '28px', height: '28px', borderRadius: '8px',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0
            }}><X size={14} /></button>
          )}
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group, gi) => (
            <div key={gi} style={{ marginBottom: '6px' }}>
              <div style={{
                fontSize: '0.6rem', fontWeight: '800', color: '#64748b',
                textTransform: 'uppercase', letterSpacing: '0.12em',
                padding: '8px 10px 4px', userSelect: 'none'
              }}>{group.label}</div>
              {group.items.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.id === 'dashboard'
                  ? location.pathname === '/dashboard'
                  : location.pathname.includes(`/dashboard/${tab.id}`);

                return (
                  <NavLink
                    key={tab.id}
                    to={tab.id === 'dashboard' ? '/dashboard' : `/dashboard/${tab.id}`}
                    end={tab.id === 'dashboard'}
                    onClick={onClose}
                    className={`sidebar-item ${isActive ? 'active' : ''}`}
                  >
                    {isActive && (
                      <div style={{
                        position: 'absolute', left: 0, top: '20%', bottom: '20%',
                        width: '3px', borderRadius: '0 3px 3px 0',
                        background: 'var(--grad-primary)'
                      }} />
                    )}
                    <Icon size={15} className="sidebar-icon" />
                    <span className="sidebar-label">{tab.label}</span>
                    {isActive && <ChevronRight size={12} style={{ opacity: 0.6 }} />}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* AI Upgrade Banner */}
        <NavLink
          to="/dashboard/results"
          onClick={onClose}
          style={{
            display: 'block',
            textDecoration: 'none',
            margin: '0 10px 10px',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.05) 0%, rgba(56,189,248,0.05) 100%)',
            border: '1px solid rgba(99,102,241,0.2)', borderRadius: '12px',
            padding: '14px', position: 'relative', overflow: 'hidden',
            cursor: 'pointer',
            transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(99,102,241,0.1)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          <div style={{ position: 'absolute', top: '-10px', right: '-10px', opacity: 0.15 }}>
            <Sparkles size={48} color="var(--accent)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
            <Sparkles size={12} color="var(--accent)" />
            <span style={{ fontSize: '0.72rem', fontWeight: '800', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>AI Pro</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.4 }}>
            Unlock advanced AI screening & analytics
          </p>
        </NavLink>

        {/* Sign Out */}
        <div style={{ padding: '10px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button onClick={handleSignOut} style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
            padding: '9px 10px', borderRadius: '10px', border: '1px solid transparent',
            background: 'transparent', color: 'var(--danger)', cursor: 'pointer',
            fontSize: '0.855rem', fontWeight: '600', transition: 'all 0.15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );
}
