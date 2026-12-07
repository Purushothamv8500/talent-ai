import React, { useState, useEffect, useRef } from 'react';
import {
  User, Shield, Key, Upload, Camera, CheckCircle2, Lock,
  Eye, EyeOff, Bell, Fingerprint, Globe, Briefcase, Mail,
  Edit3, Save, X, ChevronRight, Zap, Award, Clock,
  CreditCard, ArrowLeft, Check
} from 'lucide-react';
import { apiCall } from '../utils/api';

const PLAN_DETAILS = {
  starter: {
    name: 'Starter Recruiter Plan',
    price: '$49',
    period: '/month',
    desc: 'Up to 5 active jobs, basic AI screening, standard coding rounds, and email support.',
    iconColor: '#6366f1',
    badgeBg: 'rgba(99,102,241,0.1)',
    badgeColor: '#6366f1',
    features: [
      'Up to 5 active job listings',
      'AI candidate screening (50/mo)',
      'Standard coding tests (10 languages)',
      'Email customer support',
      'Basic applicant tracking pipeline'
    ]
  },
  pro: {
    name: 'Pro Recruiter Plan',
    price: '$149',
    period: '/month',
    desc: 'Full access to AI screening, coding rounds, and communication assessments.',
    iconColor: '#10b981',
    badgeBg: 'var(--primary-glow)',
    badgeColor: 'var(--primary)',
    features: [
      'Unlimited active job listings',
      'Unlimited AI candidate screening',
      'Advanced coding rounds (30+ languages)',
      'Interactive sandbox coding environments',
      'Communication & voice assessments',
      'Priority email & chat support (24/7)'
    ]
  },
  enterprise: {
    name: 'Enterprise Recruiter Plan',
    price: '$499',
    period: '/month',
    desc: 'Unlimited assessments, custom evaluation rubrics, dedicated manager, and phone support.',
    iconColor: '#f59e0b',
    badgeBg: 'rgba(245,158,11,0.12)',
    badgeColor: 'var(--warning)',
    features: [
      'Everything in Pro Recruiter Plan',
      'Dedicated account success manager',
      'Custom AI interview model training',
      'Custom ATS integrations (Workday, Greenhouse, etc.)',
      'Custom coding sandbox setups',
      '99.9% uptime SLA and phone support'
    ]
  }
};

const STAT_CARDS = [
  { label: 'Jobs Posted', value: '24', icon: Briefcase, color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
  { label: 'Candidates Hired', value: '138', icon: Award, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
  { label: 'Avg. Time-to-Hire', value: '12d', icon: Clock, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
];

export default function ProfileCenter({ addToast }) {
  const [profile, setProfile] = useState({
    name: 'Sarah Wilson',
    email: 'sarah@hireai.com',
    role: 'Recruiter',
    company: 'TalentAI Inc.',
    jobTitle: 'VP of Talent Acquisition',
    avatar: ''
  });
  const [password, setPassword] = useState({ current: '', newPass: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, newPass: false, confirm: false });
  const [twoFactor, setTwoFactor] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState({ ...profile });
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState('account');
  const fileRef = useRef(null);

  // Subscription plan states
  const [currentPlan, setCurrentPlan] = useState(() => localStorage.getItem('recruiter_plan') || 'pro');
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [showCheckoutForm, setShowCheckoutForm] = useState(null); // 'starter' | 'pro' | 'enterprise' or null
  const [processingCheckout, setProcessingCheckout] = useState(false);

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    try {
      const user = await apiCall('/api/auth/me');
      const emailKey = user.email ? user.email.toLowerCase().trim() : '';
      // Scope avatar key to the user's email so it is specific to them and survives logouts
      const savedAvatar = emailKey 
        ? (localStorage.getItem(`profileAvatar_${emailKey}`) || localStorage.getItem('profileAvatar') || user.avatar || '')
        : (user.avatar || '');

      const updated = {
        name: user.name || 'Sarah Wilson',
        email: user.email || 'sarah@hireai.com',
        role: user.role === 'recruiter' ? 'Recruiter' : 'Candidate',
        company: user.company || 'TalentAI Inc.',
        jobTitle: user.jobTitle || 'VP of Talent Acquisition',
        avatar: savedAvatar
      };
      setProfile(updated);
      setEditedProfile(updated);
    } catch (e) { console.error(e); }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    await new Promise(r => setTimeout(r, 800));
    setProfile({ ...editedProfile });
    setEditing(false);
    setSaving(false);
    addToast('Profile updated successfully!', 'success');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (password.newPass !== password.confirm) { addToast('Passwords do not match.', 'error'); return; }
    if (password.newPass.length < 8) { addToast('Password must be at least 8 characters.', 'error'); return; }
    setSaving(true);
    await new Promise(r => setTimeout(r, 800));
    setSaving(false);
    addToast('Password updated successfully!', 'success');
    setPassword({ current: '', newPass: '', confirm: '' });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const newAvatar = ev.target.result;
        setProfile(p => ({ ...p, avatar: newAvatar }));
        setEditedProfile(p => ({ ...p, avatar: newAvatar }));
        // Scope to current user email if available
        const emailKey = profile.email ? profile.email.toLowerCase().trim() : '';
        if (emailKey) {
          localStorage.setItem(`profileAvatar_${emailKey}`, newAvatar);
        }
        localStorage.setItem('profileAvatar', newAvatar);
        addToast('Photo updated!', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  const initials = profile.name.split(' ').map(n => n[0]).join('').toUpperCase();
  const activePlanInfo = PLAN_DETAILS[currentPlan] || PLAN_DETAILS.pro;

  const sections = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div style={{
      fontFamily: "'Inter', sans-serif",
      color: 'var(--text-primary)'
    }}>
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div className="ac-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <span style={{
                fontSize: '0.7rem', fontWeight: '700', letterSpacing: '0.12em',
                textTransform: 'uppercase', color: 'var(--primary)',
                background: 'var(--primary-glow)', padding: '3px 10px',
                borderRadius: '20px', border: '1px solid rgba(56,189,248,0.25)'
              }}>Account Settings</span>
            </div>
            <h2>My Profile</h2>
            <p>Manage your identity, credentials and workspace preferences</p>
          </div>
        </div>

        {/* Stats Strip */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
          {STAT_CARDS.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="glass-card" style={{
                flex: 1,
                padding: '20px 24px',
                display: 'flex', alignItems: 'center', gap: '16px',
                borderRadius: '16px'
              }}>
                <div style={{
                  width: '44px', height: '44px', borderRadius: '12px',
                  background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Icon size={20} color={s.color} />
                </div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-primary)', lineHeight: 1 }}>{s.value}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', fontWeight: '600' }}>{s.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '24px', alignItems: 'start' }}>

          {/* ── LEFT COLUMN ─────────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Avatar Card */}
            <div className="glass-card" style={{
              padding: '28px',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* gradient shimmer */}
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: '80px',
                background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(56, 189, 248, 0.1) 100%)',
                borderRadius: '20px 20px 0 0'
              }} />

              {/* Avatar */}
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: '16px', zIndex: 1 }}>
                {profile.avatar ? (
                  <img src={profile.avatar} alt={profile.name} style={{
                    width: '96px', height: '96px', borderRadius: '50%', objectFit: 'cover',
                    border: '3px solid rgba(56,189,248,0.5)',
                    boxShadow: '0 0 0 4px rgba(56,189,248,0.12), 0 8px 24px rgba(0,0,0,0.1)'
                  }} />
                ) : (
                  <div style={{
                    width: '96px', height: '96px', borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1 0%, #38bdf8 100%)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '2rem', fontWeight: '800', color: 'white',
                    border: '3px solid rgba(255,255,255,0.5)',
                    boxShadow: '0 0 0 4px rgba(99,102,241,0.15), 0 8px 24px rgba(0,0,0,0.1)'
                  }}>
                    {initials}
                  </div>
                )}
                <button
                  onClick={() => fileRef.current?.click()}
                  style={{
                    position: 'absolute', bottom: '0', right: '0',
                    width: '30px', height: '30px', borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                    border: '2px solid var(--bg-panel)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', color: 'white',
                    boxShadow: '0 4px 12px rgba(99,102,241,0.4)',
                    transition: 'all 0.2s'
                  }}
                  title="Change photo"
                >
                  <Camera size={13} />
                </button>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} style={{ display: 'none' }} />
              </div>

              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>{profile.name}</h3>
              <p style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{profile.jobTitle}</p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '20px' }}>
                <span style={{
                  padding: '3px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '700',
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                  background: 'var(--primary-glow)', color: 'var(--primary)',
                  border: '1px solid rgba(56,189,248,0.3)'
                }}>{profile.role}</span>
                <span style={{
                  padding: '3px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '700',
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                  background: 'var(--accent-glow)', color: 'var(--accent)',
                  border: '1px solid rgba(99,102,241,0.3)'
                }}>{profile.company}</span>
              </div>

              {/* Info rows */}
              <div style={{
                background: 'var(--bg-input)', borderRadius: '12px', padding: '14px',
                display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left',
                border: '1px solid var(--border-color)'
              }}>
                {[
                  { icon: <Mail size={13} />, label: profile.email },
                  { icon: <Globe size={13} />, label: profile.company },
                  { icon: <Shield size={13} />, label: `2FA: ${twoFactor ? 'Enabled' : 'Disabled'}`, color: twoFactor ? 'var(--primary)' : 'var(--warning)' },
                ].map((row, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{row.icon}</span>
                    <span style={{ fontSize: '0.82rem', color: row.color || 'var(--text-secondary)', fontWeight: '600', wordBreak: 'break-all' }}>{row.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Section Navigator */}
            <div className="glass-card" style={{ padding: '8px', borderRadius: '16px' }}>
              {sections.map(s => {
                const Icon = s.icon;
                const isActive = activeSection === s.id;
                return (
                  <button key={s.id} onClick={() => setActiveSection(s.id)} style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '12px 14px', borderRadius: '10px', border: 'none',
                    background: isActive ? 'var(--primary-glow)' : 'transparent',
                    color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                    cursor: 'pointer', fontWeight: '600', fontSize: '0.88rem',
                    transition: 'all 0.2s', textAlign: 'left', marginBottom: '2px',
                    borderLeft: isActive ? '2px solid var(--primary)' : '2px solid transparent'
                  }}>
                    <Icon size={16} />
                    {s.label}
                    {isActive && <ChevronRight size={14} style={{ marginLeft: 'auto' }} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── RIGHT COLUMN ────────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* ── ACCOUNT SECTION ── */}
            {activeSection === 'account' && (
              <>
                {/* General Details Card */}
                <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{
                    padding: '20px 24px', borderBottom: '1px solid var(--border-color)',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '36px', height: '36px', borderRadius: '10px',
                        background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <User size={16} color="var(--accent)" />
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                          General Details
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Your basic account information</p>
                      </div>
                    </div>
                    {!editing ? (
                      <button onClick={() => setEditing(true)} className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.83rem' }}>
                        <Edit3 size={13} /> Edit
                      </button>
                    ) : (
                      <button onClick={() => { setEditedProfile({ ...profile }); setEditing(false); }} className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.83rem', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.3)' }}>
                        <X size={13} /> Cancel
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleUpdateProfile} style={{ padding: '24px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                      {[
                        { label: 'Full Name', key: 'name', type: 'text', icon: <User size={14} /> },
                        { label: 'Email Address', key: 'email', type: 'email', icon: <Mail size={14} /> },
                        { label: 'Company', key: 'company', type: 'text', icon: <Globe size={14} /> },
                        { label: 'Job Title', key: 'jobTitle', type: 'text', icon: <Briefcase size={14} /> },
                      ].map(field => (
                        <div key={field.key}>
                          <label style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)',
                            textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px'
                          }}>
                            <span style={{ color: 'var(--text-muted)' }}>{field.icon}</span>
                            {field.label}
                          </label>
                          <input
                            type={field.type}
                            value={editedProfile[field.key]}
                            onChange={e => setEditedProfile({ ...editedProfile, [field.key]: e.target.value })}
                            disabled={!editing}
                          />
                        </div>
                      ))}
                    </div>
                    {editing && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" disabled={saving} className="btn btn-primary" style={{ padding: '11px 24px' }}>
                          {saving ? <><span style={{ width: '14px', height: '14px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} /> Saving...</> : <><Save size={15} /> Save Changes</>}
                        </button>
                      </div>
                    )}
                  </form>
                </div>

                {/* Quick Stats Info / Subscription Plan */}
                <div 
                  onClick={() => setShowPricingModal(true)}
                  className="active-plan-card"
                  style={{
                    background: 'linear-gradient(135deg, rgba(99,102,241,0.05) 0%, rgba(56, 189, 248, 0.05) 100%)',
                    border: '1px solid rgba(99,102,241,0.15)',
                    borderRadius: '16px', padding: '20px 24px',
                    display: 'flex', alignItems: 'center', gap: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative'
                  }}
                >
                  <div style={{
                    width: '44px', height: '44px', borderRadius: '12px',
                    background: 'var(--accent-glow)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', flexShrink: 0
                  }}>
                    <Zap size={20} color={activePlanInfo.iconColor} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 3px 0', fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {activePlanInfo.name}
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                      {activePlanInfo.desc}
                    </p>
                  </div>
                  <span style={{
                    padding: '4px 12px', borderRadius: '20px', flexShrink: 0,
                    background: activePlanInfo.badgeBg, color: activePlanInfo.badgeColor, fontSize: '0.72rem', fontWeight: '700',
                    border: `1px solid ${activePlanInfo.badgeColor}40`, textTransform: 'uppercase', letterSpacing: '0.06em'
                  }}>Active</span>
                </div>
              </>
            )}

            {/* ── SECURITY SECTION ── */}
            {activeSection === 'security' && (
              <>
                {/* Change Password */}
                <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{
                    padding: '20px 24px', borderBottom: '1px solid var(--border-color)',
                    display: 'flex', alignItems: 'center', gap: '12px'
                  }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px',
                      background: 'rgba(245,158,11,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <Key size={16} color="var(--warning)" />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>Change Password</h3>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Update your login credentials</p>
                    </div>
                  </div>

                  <form onSubmit={handleChangePassword} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                    {[
                      { label: 'Current Password', key: 'current', placeholder: 'Enter your current password' },
                      { label: 'New Password', key: 'newPass', placeholder: 'Minimum 8 characters' },
                      { label: 'Confirm New Password', key: 'confirm', placeholder: 'Re-enter new password' },
                    ].map(field => (
                      <div key={field.key}>
                        <label style={{
                          display: 'block', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)',
                          textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px'
                        }}>{field.label}</label>
                        <div style={{ position: 'relative' }}>
                          <Lock size={14} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                          <input
                            type={showPw[field.key] ? 'text' : 'password'}
                            placeholder={field.placeholder}
                            value={password[field.key]}
                            onChange={e => setPassword({ ...password, [field.key]: e.target.value })}
                            required
                            style={{ paddingLeft: '40px' }}
                          />
                          <button type="button" onClick={() => setShowPw(p => ({ ...p, [field.key]: !p[field.key] }))}
                            style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}>
                            {showPw[field.key] ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>
                        {field.key === 'newPass' && password.newPass && (
                          <div style={{ marginTop: '8px', display: 'flex', gap: '4px' }}>
                            {[1,2,3,4].map(i => (
                              <div key={i} style={{
                                height: '3px', flex: 1, borderRadius: '2px',
                                background: password.newPass.length >= i * 2
                                  ? (i <= 1 ? 'var(--danger)' : i <= 2 ? 'var(--warning)' : i <= 3 ? '#3b82f6' : 'var(--primary)')
                                  : 'var(--border-color)',
                                transition: 'all 0.3s'
                              }} />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                      <button type="submit" disabled={saving} className="btn btn-primary" style={{ padding: '11px 24px', background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', boxShadow: '0 4px 14px rgba(245,158,11,0.3)' }}>
                        <Key size={15} /> Update Password
                      </button>
                    </div>
                  </form>
                </div>

                {/* 2FA Card */}
                <div className="glass-card" style={{
                  padding: '24px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  border: `1px solid ${twoFactor ? 'rgba(16,185,129,0.3)' : 'var(--border-color)'}`,
                  transition: 'all 0.3s'
                }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{
                      width: '48px', height: '48px', borderRadius: '14px',
                      background: twoFactor ? 'var(--primary-glow)' : 'var(--accent-glow)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, transition: 'all 0.3s'
                    }}>
                      <Fingerprint size={22} color={twoFactor ? 'var(--primary)' : 'var(--accent)'} />
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                        Two-Factor Authentication
                      </h4>
                      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.83rem' }}>
                        {twoFactor ? 'Your account is protected with 2FA.' : 'Add an extra layer of security to your account.'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => { setTwoFactor(!twoFactor); addToast(twoFactor ? '2FA disabled' : '2FA enabled!', twoFactor ? 'warning' : 'success'); }}
                    className={twoFactor ? "btn btn-secondary" : "btn btn-primary"}
                    style={{
                      padding: '10px 22px', flexShrink: 0,
                      color: twoFactor ? 'var(--danger)' : 'white',
                      borderColor: twoFactor ? 'rgba(239,68,68,0.3)' : 'transparent',
                      background: twoFactor ? 'rgba(239,68,68,0.05)' : ''
                    }}>
                    {twoFactor ? 'Disable' : 'Enable 2FA'}
                  </button>
                </div>

                {/* Sessions Card */}
                <div className="glass-card" style={{ padding: '24px' }}>
                  <h4 style={{ margin: '0 0 16px 0', fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Shield size={15} color="var(--text-muted)" /> Active Sessions
                  </h4>
                  {[
                    { device: 'Chrome on Windows', location: 'Hyderabad, IN', time: 'Active now', current: true },
                    { device: 'Safari on iPhone', location: 'Mumbai, IN', time: '2 hours ago', current: false },
                  ].map((session, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 0', borderBottom: i === 0 ? '1px solid var(--border-color)' : 'none'
                    }}>
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '2px' }}>
                          {session.device} {session.current && <span style={{ fontSize: '0.7rem', background: 'var(--primary-glow)', color: 'var(--primary)', padding: '1px 7px', borderRadius: '10px', marginLeft: '6px', fontWeight: '700' }}>Current</span>}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{session.location} · {session.time}</div>
                      </div>
                      {!session.current && (
                        <button style={{ background: 'none', border: '1px solid rgba(239,68,68,0.25)', color: 'var(--danger)', borderRadius: '8px', padding: '5px 12px', fontSize: '0.78rem', cursor: 'pointer', fontWeight: '600' }}>
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* ── NOTIFICATIONS SECTION ── */}
            {activeSection === 'notifications' && (
              <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Bell size={16} color="var(--primary)" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>Notification Preferences</h3>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Control what you get notified about</p>
                  </div>
                </div>
                <div style={{ padding: '8px' }}>
                  {[
                    { label: 'New candidate applications', desc: 'Get notified when someone applies to your jobs', on: true },
                    { label: 'Assessment completions', desc: 'Alerts when candidates finish assessments', on: true },
                    { label: 'Interview reminders', desc: '15-minute reminders before scheduled interviews', on: true },
                    { label: 'Pipeline updates', desc: 'Stage changes and candidate movements', on: false },
                    { label: 'Weekly summary digest', desc: 'Weekly email with key hiring metrics', on: false },
                  ].map((item, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '16px', borderRadius: '12px', transition: 'all 0.15s',
                      cursor: 'pointer'
                    }}>
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '2px' }}>{item.label}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{item.desc}</div>
                      </div>
                      <div style={{
                        width: '44px', height: '24px', borderRadius: '12px',
                        background: item.on ? 'var(--primary)' : 'var(--border-color)',
                        position: 'relative', flexShrink: 0, transition: 'all 0.3s',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}>
                        <div style={{
                          position: 'absolute', top: '3px',
                          left: item.on ? '22px' : '3px',
                          width: '16px', height: '16px', borderRadius: '50%',
                          background: 'white', transition: 'all 0.3s',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showPricingModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '24px', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
          background: 'rgba(11, 15, 26, 0.75)'
        }}>
          <div style={{
            background: '#151c2c',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '24px', width: '100%', maxWidth: '960px',
            boxShadow: '0 24px 50px rgba(0,0,0,0.5)',
            overflow: 'hidden', display: 'flex', flexDirection: 'column',
            maxHeight: '90vh'
          }}>
            {/* Header */}
            <div style={{
              padding: '24px 32px',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'rgba(255,255,255,0.01)'
            }}>
              <div>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.25rem', fontWeight: '800', color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CreditCard size={20} color="#38bdf8" /> TalentAI Subscription Plans
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#94a3b8' }}>
                  Scale your candidate sourcing and screening with advanced AI capabilities.
                </p>
              </div>
              <button 
                onClick={() => { setShowPricingModal(false); setShowCheckoutForm(null); }}
                style={{
                  background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '50%',
                  width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#94a3b8', transition: 'all 0.2s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.color = '#ffffff';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.color = '#94a3b8';
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Content area */}
            <div style={{ padding: '32px', overflowY: 'auto', flex: 1 }}>
              {!showCheckoutForm ? (
                /* Grid of Plans */
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                    {Object.entries(PLAN_DETAILS).map(([key, plan]) => {
                      const isCurrent = currentPlan === key;
                      const isPro = key === 'pro';
                      return (
                        <div 
                          key={key} 
                          className={`pricing-plan-card ${isCurrent ? 'current' : ''} ${isPro ? 'pro-card' : ''}`}
                          style={{
                            border: isCurrent ? '1.5px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                            borderRadius: '20px',
                            padding: '28px 24px',
                            display: 'flex',
                            flexDirection: 'column',
                            background: isCurrent ? 'rgba(56, 189, 248, 0.03)' : 'rgba(30, 41, 59, 0.3)',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            position: 'relative'
                          }}
                        >
                          {isPro && !isCurrent && (
                            <span style={{
                              position: 'absolute', top: '12px', right: '12px',
                              background: '#f59e0b', color: '#0b0f19',
                              fontSize: '0.65rem', fontWeight: '800', padding: '2px 8px',
                              borderRadius: '10px', textTransform: 'uppercase', letterSpacing: '0.05em'
                            }}>Recommended</span>
                          )}
                          {isCurrent && (
                            <span style={{
                              position: 'absolute', top: '12px', right: '12px',
                              background: '#38bdf8', color: '#0b0f19',
                              fontSize: '0.65rem', fontWeight: '800', padding: '2px 8px',
                              borderRadius: '10px', textTransform: 'uppercase', letterSpacing: '0.05em'
                            }}>Active Plan</span>
                          )}
                          
                          <h4 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', fontWeight: '750', color: 'white' }}>
                            {plan.name.replace(' Recruiter Plan', '')}
                          </h4>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '16px' }}>
                            <span style={{ fontSize: '2rem', fontWeight: '800', color: 'white' }}>{plan.price}</span>
                            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{plan.period}</span>
                          </div>

                          <p style={{ margin: '0 0 20px 0', fontSize: '0.8rem', color: '#cbd5e1', minHeight: '48px', lineHeight: '1.4' }}>
                            {plan.desc}
                          </p>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px', flex: 1 }}>
                            {plan.features.map((feat, i) => (
                              <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '0.78rem', color: '#e2e8f0' }}>
                                <Check size={14} color="#38bdf8" style={{ marginTop: '2px', flexShrink: 0 }} />
                                <span>{feat}</span>
                              </div>
                            ))}
                          </div>

                          <button
                            disabled={isCurrent}
                            onClick={() => setShowCheckoutForm(key)}
                            style={{
                              width: '100%',
                              padding: '12px',
                              borderRadius: '12px',
                              border: 'none',
                              cursor: isCurrent ? 'default' : 'pointer',
                              background: isCurrent 
                                ? 'rgba(255,255,255,0.04)' 
                                : isPro 
                                  ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' 
                                  : 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                              color: isCurrent ? '#64748b' : 'white',
                              fontWeight: '700',
                              fontSize: '0.85rem',
                              transition: 'all 0.2s',
                              boxShadow: isCurrent ? 'none' : '0 4px 12px rgba(0,0,0,0.15)',
                            }}
                            onMouseEnter={e => {
                              if (!isCurrent) e.currentTarget.style.transform = 'translateY(-1px)';
                            }}
                            onMouseLeave={e => {
                              if (!isCurrent) e.currentTarget.style.transform = 'none';
                            }}
                          >
                            {isCurrent ? 'Current Plan' : 'Select Plan'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Mock Checkout form screen */
                <div style={{ maxWidth: '480px', margin: '0 auto', background: 'rgba(255,255,255,0.02)', padding: '28px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.04)' }}>
                  {/* Back Button */}
                  <button
                    onClick={() => setShowCheckoutForm(null)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                      fontSize: '0.8rem', color: '#94a3b8', marginBottom: '20px', padding: 0, fontWeight: '600'
                    }}
                    onMouseEnter={e => e.currentTarget.style.color = '#ffffff'}
                    onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                  >
                    <ArrowLeft size={14} /> Back to plans
                  </button>

                  <h4 style={{ margin: '0 0 4px 0', fontSize: '1.05rem', fontWeight: '700', color: 'white' }}>
                    Complete Subscription
                  </h4>
                  <p style={{ margin: '0 0 24px 0', fontSize: '0.8rem', color: '#cbd5e1' }}>
                    You are upgrading to <strong>{PLAN_DETAILS[showCheckoutForm].name}</strong> for <strong>{PLAN_DETAILS[showCheckoutForm].price}/mo</strong>.
                  </p>

                  {processingCheckout ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>
                      <div style={{
                        width: '40px', height: '40px', borderRadius: '50%',
                        border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: '#38bdf8',
                        animation: 'spin 1s linear infinite', marginBottom: '16px'
                      }} />
                      <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'white' }}>Processing secure payment...</span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>Please do not close this window</span>
                    </div>
                  ) : (
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      setProcessingCheckout(true);
                      setTimeout(() => {
                        setCurrentPlan(showCheckoutForm);
                        localStorage.setItem('recruiter_plan', showCheckoutForm);
                        addToast(`Successfully subscribed to ${PLAN_DETAILS[showCheckoutForm].name}!`, 'success');
                        setProcessingCheckout(false);
                        setShowCheckoutForm(null);
                        setShowPricingModal(false);
                      }, 1800);
                    }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                          Cardholder Name
                        </label>
                        <input 
                          type="text" 
                          required 
                          defaultValue={profile.name} 
                          placeholder="Sarah Wilson"
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white', fontSize: '0.85rem' }} 
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                          Card Number
                        </label>
                        <div style={{ position: 'relative' }}>
                          <CreditCard size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                          <input 
                            type="text" 
                            required 
                            maxLength="19"
                            defaultValue="4242 •••• •••• 4242"
                            placeholder="4242 4242 4242 4242"
                            style={{ width: '100%', padding: '10px 14px 10px 38px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white', fontSize: '0.85rem' }} 
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '12px' }}>
                        <div style={{ flex: 1 }}>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                            Expiration
                          </label>
                          <input 
                            type="text" 
                            required 
                            maxLength="5"
                            defaultValue="12/28"
                            placeholder="MM/YY"
                            style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white', fontSize: '0.85rem', textAlign: 'center' }} 
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                            CVC
                          </label>
                          <input 
                            type="password" 
                            required 
                            maxLength="3"
                            defaultValue="123"
                            placeholder="•••"
                            style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white', fontSize: '0.85rem', textAlign: 'center' }} 
                          />
                        </div>
                      </div>

                      <button 
                        type="submit" 
                        style={{
                          width: '100%', padding: '12px', borderRadius: '12px', border: 'none', cursor: 'pointer',
                          background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)', color: 'white', fontWeight: '700',
                          fontSize: '0.88rem', marginTop: '12px', boxShadow: '0 4px 14px rgba(56, 189, 248, 0.3)', transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'none'}
                      >
                        Confirm & Pay {PLAN_DETAILS[showCheckoutForm].price}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        
        .active-plan-card:hover {
          transform: translateY(-2px);
          border-color: rgba(99,102,241,0.4) !important;
          box-shadow: 0 8px 24px rgba(99,102,241,0.1);
          background: linear-gradient(135deg, rgba(99,102,241,0.09) 0%, rgba(56, 189, 248, 0.09) 100%) !important;
        }

        .pricing-plan-card:hover {
          transform: translateY(-4px);
          background: rgba(30, 41, 59, 0.45) !important;
          border-color: rgba(255, 255, 255, 0.15) !important;
          box-shadow: 0 12px 30px rgba(0,0,0,0.2);
        }

        .pricing-plan-card.pro-card:hover {
          border-color: rgba(56, 189, 248, 0.4) !important;
          box-shadow: 0 12px 30px rgba(56, 189, 248, 0.1) !important;
        }

        .pricing-plan-card.current:hover {
          border-color: var(--primary) !important;
          box-shadow: 0 12px 30px rgba(56, 189, 248, 0.15) !important;
        }
      `}</style>
    </div>
  );
}
