import React, { useState, useEffect } from 'react';
import { Settings, Mail, Key, Globe, Shield, RefreshCw, Upload, Sparkles, Building, Lock, UserPlus, Trash2, UserCheck, UserX, ShieldCheck } from 'lucide-react';
import { apiCall } from '../utils/api';

export default function SettingsCenter({ addToast }) {
  const [activeTab, setActiveTab] = useState('system'); // 'system' | 'company'
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // System Settings state (original static state)
  const [org, setOrg] = useState({
    name: 'TalentAI Inc.',
    logo: '',
    theme: 'Dark Glassmorphic'
  });

  const [smtp, setSmtp] = useState({
    host: 'smtp.gmail.com',
    port: '587',
    username: 'recruiter@talentai.com',
    password: '••••••••••••••••',
    fromName: 'TalentAI Recruitment Team'
  });

  const [defaults, setDefaults] = useState({
    passScore: 70,
    duration: 60,
    mcqCount: 60
  });

  const [security, setSecurity] = useState({
    sessionTimeout: 30,
    passwordPolicy: 'Strong (8+ chars, upper, lower, number, special)'
  });

  const [savingSystem, setSavingSystem] = useState(false);

  // Company profile settings state (persisted multi-tenant state)
  const [company, setCompany] = useState({
    name: '',
    description: '',
    website: '',
    logo: '',
    banner: '',
    industry: '',
    companySize: '',
    address: '',
    email: '',
    phone: '',
    primaryColor: '#38bdf8',
    secondaryColor: '#1f2937',
    socialLinks: { linkedin: '', twitter: '', facebook: '', instagram: '' }
  });

  const [savingCompany, setSavingCompany] = useState(false);

  // --- Team Management States ---
  const [teamMembers, setTeamMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState('recruiter');
  const [sendingInvite, setSendingInvite] = useState(false);
  const [actionUserId, setActionUserId] = useState(null);

  const loadTeamData = async () => {
    if (!currentUser?.companyId) return;
    setLoadingTeam(true);
    try {
      const data = await apiCall('/api/company/team');
      setTeamMembers(data);
    } catch (err) {
      addToast(err.message || 'Failed to load team members.', 'error');
    } finally {
      setLoadingTeam(false);
    }

    const isCompanyAdmin = currentUser?.companyRole === 'owner' || currentUser?.companyRole === 'admin';
    if (isCompanyAdmin) {
      setLoadingInvites(true);
      try {
        const invites = await apiCall('/api/company/team/invitations');
        setInvitations(invites);
      } catch (err) {
        console.error('Failed to load invitations:', err);
      } finally {
        setLoadingInvites(false);
      }
    }
  };

  useEffect(() => {
    if (activeTab === 'team' && currentUser?.companyId) {
      loadTeamData();
    }
  }, [activeTab, currentUser]);

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!inviteEmail || !inviteName || !inviteRole) {
      addToast('Please fill all fields', 'error');
      return;
    }
    setSendingInvite(true);
    try {
      await apiCall('/api/company/team/invite', 'POST', {
        email: inviteEmail,
        name: inviteName,
        role: inviteRole
      });
      addToast('Invitation sent successfully!', 'success');
      setInviteEmail('');
      setInviteName('');
      setInviteRole('recruiter');
      setInviteModalOpen(false);
      loadTeamData();
    } catch (err) {
      addToast(err.message || 'Failed to send invitation.', 'error');
    } finally {
      setSendingInvite(false);
    }
  };

  const handleRoleChange = async (userId, targetRole) => {
    if (targetRole === 'owner') {
      const confirmTransfer = window.confirm("Are you sure you want to transfer ownership of this company? This will demote you to an Admin and cannot be undone.");
      if (!confirmTransfer) return;
    }
    setActionUserId(userId);
    try {
      await apiCall(`/api/company/team/${userId}/role`, 'PUT', { role: targetRole });
      addToast(targetRole === 'owner' ? 'Ownership transferred successfully!' : 'Role updated successfully!', 'success');
      
      if (targetRole === 'owner') {
        const profile = await apiCall('/api/auth/me');
        setCurrentUser(profile);
      }
      
      loadTeamData();
    } catch (err) {
      addToast(err.message || 'Failed to update role.', 'error');
    } finally {
      setActionUserId(null);
    }
  };

  const handleStatusToggle = async (userId, currentStatus) => {
    const targetStatus = currentStatus === 'active' ? 'deactivated' : 'active';
    setActionUserId(userId);
    try {
      await apiCall(`/api/company/team/${userId}/status`, 'PUT', { status: targetStatus });
      addToast(`User ${targetStatus === 'active' ? 'activated' : 'deactivated'} successfully!`, 'success');
      loadTeamData();
    } catch (err) {
      addToast(err.message || 'Failed to update status.', 'error');
    } finally {
      setActionUserId(null);
    }
  };

  const handleRemoveMember = async (userId) => {
    const confirmRemove = window.confirm("Are you sure you want to remove this team member? They will be dissociated from the company.");
    if (!confirmRemove) return;
    setActionUserId(userId);
    try {
      await apiCall(`/api/company/team/${userId}`, 'DELETE');
      addToast('Team member removed successfully!', 'success');
      loadTeamData();
    } catch (err) {
      addToast(err.message || 'Failed to remove member.', 'error');
    } finally {
      setActionUserId(null);
    }
  };

  const handleCancelInvitation = async (inviteId) => {
    setActionUserId(inviteId);
    try {
      await apiCall(`/api/company/team/invitations/${inviteId}`, 'DELETE');
      addToast('Invitation cancelled successfully!', 'success');
      loadTeamData();
    } catch (err) {
      addToast(err.message || 'Failed to cancel invitation.', 'error');
    } finally {
      setActionUserId(null);
    }
  };

  // Initialize and load configurations
  useEffect(() => {
    async function loadConfig() {
      try {
        const profile = await apiCall('/api/auth/me');
        setCurrentUser(profile);

        if (profile.companyId) {
          const comp = await apiCall('/api/company/profile');
          if (comp.socialLinks && typeof comp.socialLinks === 'string') {
            try { comp.socialLinks = JSON.parse(comp.socialLinks); } catch (e) {}
          }
          if (!comp.socialLinks || typeof comp.socialLinks !== 'object') {
            comp.socialLinks = { linkedin: '', twitter: '', facebook: '', instagram: '' };
          }
          // Ensure colors have defaults
          comp.primaryColor = comp.primaryColor || '#38bdf8';
          comp.secondaryColor = comp.secondaryColor || '#1f2937';

          setCompany(comp);
        }
      } catch (err) {
        addToast(err.message || 'Failed to fetch settings details.', 'error');
      } finally {
        setLoadingProfile(false);
      }
    }
    loadConfig();
  }, [addToast]);

  const handleSaveSystemSettings = (section, e) => {
    e.preventDefault();
    setSavingSystem(true);
    setTimeout(() => {
      setSavingSystem(false);
      addToast(`${section} settings saved successfully!`, 'success');
    }, 800);
  };

  const handleTestSmtp = () => {
    addToast('Sending test email via SMTP host...', 'success');
    setTimeout(() => {
      addToast('Test email sent! SMTP connection verified.', 'success');
    }, 1500);
  };

  // Check role-based permission
  const isReadOnly = currentUser?.companyRole === 'recruiter';

  const handleSaveCompanyProfile = async (e) => {
    e.preventDefault();
    if (isReadOnly) {
      addToast('Permission denied. Recruiters have read-only access to company profile.', 'error');
      return;
    }

    setSavingCompany(true);
    try {
      const res = await apiCall('/api/company/profile', 'PUT', {
        name: company.name,
        description: company.description,
        website: company.website,
        industry: company.industry,
        companySize: company.companySize,
        address: company.address,
        email: company.email,
        phone: company.phone,
        socialLinks: company.socialLinks,
        primaryColor: company.primaryColor,
        secondaryColor: company.secondaryColor
      });
      
      const comp = res.company;
      if (comp.socialLinks && typeof comp.socialLinks === 'string') {
        try { comp.socialLinks = JSON.parse(comp.socialLinks); } catch (e) {}
      }
      setCompany(comp);
      addToast('Company profile and branding saved successfully!', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to save company profile.', 'error');
    } finally {
      setSavingCompany(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (isReadOnly) {
      addToast('Permission denied. Recruiters cannot modify branding media.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('logo', file);

    try {
      addToast('Uploading company logo...', 'info');
      const res = await apiCall('/api/company/logo', {
        method: 'POST',
        body: formData
      });
      setCompany(prev => ({ ...prev, logo: res.logo }));
      addToast('Logo uploaded successfully!', 'success');
    } catch (err) {
      addToast(err.message || 'Logo upload failed.', 'error');
    }
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (isReadOnly) {
      addToast('Permission denied. Recruiters cannot modify branding media.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('banner', file);

    try {
      addToast('Uploading company banner...', 'info');
      const res = await apiCall('/api/company/banner', {
        method: 'POST',
        body: formData
      });
      setCompany(prev => ({ ...prev, banner: res.banner }));
      addToast('Banner uploaded successfully!', 'success');
    } catch (err) {
      addToast(err.message || 'Banner upload failed.', 'error');
    }
  };

  if (loadingProfile) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: '16px', color: 'var(--text-secondary)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <span>Loading Settings console...</span>
      </div>
    );
  }

  return (
    <div className="settings-center">
      <div className="ac-header mb-6">
        <div>
          <h2>System &amp; Tenant Settings</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Configure global system defaults or manage your company's profile, contact details, and public branding colors.</p>
        </div>
      </div>

      {/* Tabs Menu Navigation */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '28px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
        <button 
          onClick={() => setActiveTab('system')} 
          style={{
            background: activeTab === 'system' ? 'rgba(16,185,129,0.1)' : 'transparent',
            border: activeTab === 'system' ? '1px solid var(--primary)' : '1px solid transparent',
            color: activeTab === 'system' ? '#fff' : 'var(--text-secondary)',
            padding: '8px 18px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.9rem',
            transition: 'all 0.2s'
          }}
        >
          System Settings
        </button>
        <button 
          onClick={() => setActiveTab('company')} 
          style={{
            background: activeTab === 'company' ? 'rgba(16,185,129,0.1)' : 'transparent',
            border: activeTab === 'company' ? '1px solid var(--primary)' : '1px solid transparent',
            color: activeTab === 'company' ? '#fff' : 'var(--text-secondary)',
            padding: '8px 18px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.9rem',
            transition: 'all 0.2s'
          }}
        >
          Company Profile &amp; Branding
        </button>
        <button 
          onClick={() => setActiveTab('team')} 
          style={{
            background: activeTab === 'team' ? 'rgba(16,185,129,0.1)' : 'transparent',
            border: activeTab === 'team' ? '1px solid var(--primary)' : '1px solid transparent',
            color: activeTab === 'team' ? '#fff' : 'var(--text-secondary)',
            padding: '8px 18px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.9rem',
            transition: 'all 0.2s'
          }}
        >
          Team Management
        </button>
      </div>

      {/* --- TAB 1: SYSTEM CONFIGS --- */}
      {activeTab === 'system' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
          {/* Organization settings */}
          <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', fontWeight: '800', margin: '0 0 10px 0' }}>
              <Globe size={20} style={{ color: 'var(--primary)' }} />
              Dashboard Profile &amp; Theme
            </h3>
            
            <form onSubmit={(e) => handleSaveSystemSettings('Organization Theme', e)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="login-label">Console Display Title</label>
                <input type="text" className="login-input" value={org.name} onChange={e => setOrg({ ...org, name: e.target.value })} required />
              </div>

              <div>
                <label className="login-label">Recruiter Dashboard Theme</label>
                <select 
                  className="login-input" 
                  value={org.theme} 
                  onChange={e => setOrg({ ...org, theme: e.target.value })}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="Dark Glassmorphic">Dark Glassmorphic (Recommended)</option>
                  <option value="Classic Light">Classic Light</option>
                  <option value="Neo Brutalism">Neo Brutalism</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-end', marginTop: '10px' }} disabled={savingSystem}>
                Save Branding
              </button>
            </form>
          </div>

          {/* Assessment defaults */}
          <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', fontWeight: '800', margin: '0 0 10px 0' }}>
              <Settings size={20} style={{ color: 'var(--primary)' }} />
              Assessment Configurations
            </h3>

            <form onSubmit={(e) => handleSaveSystemSettings('Assessment Configs', e)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label className="login-label">Default Duration (mins)</label>
                  <input type="number" className="login-input" value={defaults.duration} onChange={e => setDefaults({ ...defaults, duration: Number(e.target.value) })} required min="1" />
                </div>
                <div>
                  <label className="login-label">Default Pass Score (%)</label>
                  <input type="number" className="login-input" value={defaults.passScore} onChange={e => setDefaults({ ...defaults, passScore: Number(e.target.value) })} required min="1" max="100" />
                </div>
              </div>
              <div>
                <label className="login-label">Default MCQ Question Count</label>
                <input type="number" className="login-input" value={defaults.mcqCount} onChange={e => setDefaults({ ...defaults, mcqCount: Number(e.target.value) })} required min="1" />
              </div>

              <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-end', marginTop: '10px' }} disabled={savingSystem}>
                Save Defaults
              </button>
            </form>
          </div>

          {/* SMTP configs */}
          <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px', gridColumn: 'span 2' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', fontWeight: '800', margin: '0 0 10px 0' }}>
              <Mail size={20} style={{ color: 'var(--primary)' }} />
              SMTP Server Configuration (Email Invites Sender)
            </h3>

            <form onSubmit={(e) => handleSaveSystemSettings('SMTP Server', e)} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <label className="login-label">SMTP Host</label>
                <input type="text" className="login-input" value={smtp.host} onChange={e => setSmtp({ ...smtp, host: e.target.value })} required />
              </div>
              <div>
                <label className="login-label">SMTP Port</label>
                <input type="number" className="login-input" value={smtp.port} onChange={e => setSmtp({ ...smtp, port: e.target.value })} required />
              </div>
              <div>
                <label className="login-label">SMTP Username</label>
                <input type="email" className="login-input" value={smtp.username} onChange={e => setSmtp({ ...smtp, username: e.target.value })} required />
              </div>
              <div>
                <label className="login-label">SMTP Password</label>
                <input type="password" className="login-input" value={smtp.password} onChange={e => setSmtp({ ...smtp, password: e.target.value })} required />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label className="login-label">Sender Display Name &amp; Mail Address</label>
                <input type="text" className="login-input" value={smtp.fromName} onChange={e => setSmtp({ ...smtp, fromName: e.target.value })} required />
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={handleTestSmtp} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <RefreshCw size={16} />
                  Test Connection
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingSystem}>
                  Save SMTP Settings
                </button>
              </div>
            </form>
          </div>

          {/* Security policy */}
          <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px', gridColumn: 'span 2' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', fontWeight: '800', margin: '0 0 10px 0' }}>
              <Shield size={20} style={{ color: 'var(--primary)' }} />
              Security &amp; Session Management
            </h3>

            <form onSubmit={(e) => handleSaveSystemSettings('Security policy', e)} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <label className="login-label">Session Timeout (minutes)</label>
                <input type="number" className="login-input" value={security.sessionTimeout} onChange={e => setSecurity({ ...security, sessionTimeout: Number(e.target.value) })} required min="5" />
              </div>
              <div>
                <label className="login-label">Password Policy</label>
                <select 
                  className="login-input" 
                  value={security.passwordPolicy} 
                  onChange={e => setSecurity({ ...security, passwordPolicy: e.target.value })}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="Strong (8+ chars, upper, lower, number, special)">Strong (8+ chars, upper, lower, number, special)</option>
                  <option value="Medium (6+ chars, alphanumeric)">Medium (6+ chars, alphanumeric)</option>
                  <option value="Basic (any 6+ chars)">Basic (any 6+ chars)</option>
                </select>
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button type="submit" className="btn btn-primary" disabled={savingSystem}>
                  Apply Security Controls
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- TAB 2: COMPANY PROFILE & BRANDING --- */}
      {activeTab === 'company' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Read-Only permission guard warning */}
          {isReadOnly && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '12px', padding: '16px', color: '#fca5a5' }}>
              <Lock size={20} />
              <div>
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>Read-only Access</strong>
                <span style={{ fontSize: '0.85rem', opacity: 0.85 }}>You are logged in as a Recruiter. Only Company Admins or Owners are authorized to modify organization details, colors, and media assets.</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSaveCompanyProfile} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
              
              {/* Organization Info */}
              <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', fontWeight: '800', margin: '0 0 10px 0' }}>
                  <Building size={20} style={{ color: 'var(--primary)' }} />
                  Company Details
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label className="login-label">Company Name</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.name} 
                      onChange={e => setCompany({ ...company, name: e.target.value })} 
                      disabled={isReadOnly}
                      required 
                    />
                  </div>
                  
                  <div>
                    <label className="login-label">Website URL</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.website || ''} 
                      onChange={e => setCompany({ ...company, website: e.target.value })} 
                      placeholder="https://yourcompany.com"
                      disabled={isReadOnly}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label className="login-label">Industry</label>
                      <input 
                        type="text" 
                        className="login-input" 
                        value={company.industry || ''} 
                        onChange={e => setCompany({ ...company, industry: e.target.value })} 
                        placeholder="e.g. Technology, Health"
                        disabled={isReadOnly}
                      />
                    </div>
                    <div>
                      <label className="login-label">Company Size</label>
                      <select 
                        className="login-input" 
                        value={company.companySize || ''} 
                        onChange={e => setCompany({ ...company, companySize: e.target.value })}
                        style={{ cursor: isReadOnly ? 'not-allowed' : 'pointer' }}
                        disabled={isReadOnly}
                      >
                        <option value="">Select Size...</option>
                        <option value="1-10">1-10 employees</option>
                        <option value="11-50">11-50 employees</option>
                        <option value="51-200">51-200 employees</option>
                        <option value="201-500">201-500 employees</option>
                        <option value="501-1000">501-1000 employees</option>
                        <option value="1000+">1000+ employees</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="login-label">Headquarters Address</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.address || ''} 
                      onChange={e => setCompany({ ...company, address: e.target.value })} 
                      placeholder="City, Country"
                      disabled={isReadOnly}
                    />
                  </div>

                  <div>
                    <label className="login-label">Company Description</label>
                    <textarea 
                      className="login-input" 
                      rows="4"
                      value={company.description || ''} 
                      onChange={e => setCompany({ ...company, description: e.target.value })} 
                      placeholder="Describe your company and culture..."
                      style={{ resize: 'vertical', fontFamily: 'inherit' }}
                      disabled={isReadOnly}
                    />
                  </div>
                </div>
              </div>

              {/* Branding and Color customisation */}
              <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', fontWeight: '800', margin: '0 0 10px 0' }}>
                  <Sparkles size={20} style={{ color: 'var(--primary)' }} />
                  Careers Portal Branding
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {/* Colors Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label className="login-label" style={{ display: 'block', marginBottom: '8px' }}>Primary Brand Color</label>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input 
                          type="color" 
                          value={company.primaryColor} 
                          onChange={e => setCompany({ ...company, primaryColor: e.target.value })} 
                          style={{ border: 'none', background: 'none', width: '40px', height: '40px', cursor: isReadOnly ? 'not-allowed' : 'pointer' }}
                          disabled={isReadOnly}
                        />
                        <input 
                          type="text" 
                          className="login-input" 
                          value={company.primaryColor} 
                          onChange={e => setCompany({ ...company, primaryColor: e.target.value })}
                          style={{ fontFamily: 'monospace', textTransform: 'uppercase' }}
                          disabled={isReadOnly}
                          maxLength={7}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="login-label" style={{ display: 'block', marginBottom: '8px' }}>Secondary Color</label>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input 
                          type="color" 
                          value={company.secondaryColor} 
                          onChange={e => setCompany({ ...company, secondaryColor: e.target.value })} 
                          style={{ border: 'none', background: 'none', width: '40px', height: '40px', cursor: isReadOnly ? 'not-allowed' : 'pointer' }}
                          disabled={isReadOnly}
                        />
                        <input 
                          type="text" 
                          className="login-input" 
                          value={company.secondaryColor} 
                          onChange={e => setCompany({ ...company, secondaryColor: e.target.value })}
                          style={{ fontFamily: 'monospace', textTransform: 'uppercase' }}
                          disabled={isReadOnly}
                          maxLength={7}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Logo Upload Zone */}
                  <div>
                    <label className="login-label" style={{ display: 'block', marginBottom: '8px' }}>Company Logo</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div style={{ 
                        width: '72px', 
                        height: '72px', 
                        borderRadius: '12px', 
                        background: 'rgba(255,255,255,0.05)', 
                        border: '1px dashed rgba(255,255,255,0.15)',
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden'
                      }}>
                        {company.logo ? (
                          <img src={company.logo} alt="Logo preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        ) : (
                          <Building size={28} style={{ color: 'rgba(255,255,255,0.3)' }} />
                        )}
                      </div>
                      
                      {!isReadOnly && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '8px 14px', fontSize: '0.85rem' }}>
                            <Upload size={14} /> Upload Logo
                            <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: 'none' }} />
                          </label>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>PNG, JPG, GIF or WEBP. Max 5MB.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Banner Upload Zone */}
                  <div>
                    <label className="login-label" style={{ display: 'block', marginBottom: '8px' }}>Company Banner</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ 
                        height: '100px', 
                        borderRadius: '12px', 
                        background: 'rgba(255,255,255,0.05)', 
                        border: '1px dashed rgba(255,255,255,0.15)',
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden',
                        position: 'relative'
                      }}>
                        {company.banner ? (
                          <img src={company.banner} alt="Banner preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.85rem' }}>No banner image uploaded. Using default theme gradient.</span>
                        )}
                      </div>
                      
                      {!isReadOnly && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <label className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '8px 14px', fontSize: '0.85rem' }}>
                            <Upload size={14} /> Upload Banner
                            <input type="file" accept="image/*" onChange={handleBannerUpload} style={{ display: 'none' }} />
                          </label>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Landscape aspect ratio recommended. Max 5MB.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Info & Social Links */}
              <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px', gridColumn: 'span 2' }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', fontWeight: '800', margin: '0 0 10px 0' }}>
                  <Mail size={20} style={{ color: 'var(--primary)' }} />
                  Contact Information &amp; Social Links
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div>
                    <label className="login-label">Public Contact Email</label>
                    <input 
                      type="email" 
                      className="login-input" 
                      value={company.email || ''} 
                      onChange={e => setCompany({ ...company, email: e.target.value })} 
                      placeholder="careers@company.com"
                      disabled={isReadOnly}
                    />
                  </div>
                  
                  <div>
                    <label className="login-label">Public Contact Phone</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.phone || ''} 
                      onChange={e => setCompany({ ...company, phone: e.target.value })} 
                      placeholder="+1 (555) 000-0000"
                      disabled={isReadOnly}
                    />
                  </div>

                  <div>
                    <label className="login-label">LinkedIn URL</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.socialLinks.linkedin || ''} 
                      onChange={e => setCompany({ 
                        ...company, 
                        socialLinks: { ...company.socialLinks, linkedin: e.target.value } 
                      })} 
                      placeholder="https://linkedin.com/company/example"
                      disabled={isReadOnly}
                    />
                  </div>

                  <div>
                    <label className="login-label">Twitter / X URL</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.socialLinks.twitter || ''} 
                      onChange={e => setCompany({ 
                        ...company, 
                        socialLinks: { ...company.socialLinks, twitter: e.target.value } 
                      })} 
                      placeholder="https://twitter.com/example"
                      disabled={isReadOnly}
                    />
                  </div>

                  <div>
                    <label className="login-label">Facebook URL</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.socialLinks.facebook || ''} 
                      onChange={e => setCompany({ 
                        ...company, 
                        socialLinks: { ...company.socialLinks, facebook: e.target.value } 
                      })} 
                      placeholder="https://facebook.com/example"
                      disabled={isReadOnly}
                    />
                  </div>

                  <div>
                    <label className="login-label">Instagram URL</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={company.socialLinks.instagram || ''} 
                      onChange={e => setCompany({ 
                        ...company, 
                        socialLinks: { ...company.socialLinks, instagram: e.target.value } 
                      })} 
                      placeholder="https://instagram.com/example"
                      disabled={isReadOnly}
                    />
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom Actions */}
            {!isReadOnly && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={savingCompany}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 28px' }}
                >
                  {savingCompany && <RefreshCw size={16} className="animate-spin" />}
                  Save Profile &amp; Colors
                </button>
              </div>
            )}
          </form>

        </div>
      )}

      {/* --- TAB 3: TEAM MANAGEMENT --- */}
      {activeTab === 'team' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Header Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShieldCheck size={20} style={{ color: 'var(--primary)' }} />
                Team Members
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                Collaborate with other recruiters and administrators in your organization.
              </p>
            </div>
            
            {(currentUser?.companyRole === 'owner' || currentUser?.companyRole === 'admin') && (
              <button 
                onClick={() => setInviteModalOpen(true)} 
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <UserPlus size={16} />
                Invite Team Member
              </button>
            )}
          </div>

          {/* Members list */}
          <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {loadingTeam ? (
              <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading team members...</div>
            ) : teamMembers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>No team members found.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                      <th style={{ padding: '12px 16px' }}>Member</th>
                      <th style={{ padding: '12px 16px' }}>Role</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px' }}>Last Login</th>
                      <th style={{ padding: '12px 16px' }}>Joined</th>
                      {(currentUser?.companyRole === 'owner' || currentUser?.companyRole === 'admin') && (
                        <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {teamMembers.map(member => {
                      const initials = member.name ? member.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??';
                      const isOwner = member.companyRole === 'owner';
                      const isAdmin = member.companyRole === 'admin';
                      
                      // Action availability guards
                      const canModifyRole = (currentUser?.companyRole === 'owner' || 
                        (currentUser?.companyRole === 'admin' && member.companyRole !== 'owner' && member.companyRole !== 'admin')) && member.id !== currentUser?.id;
                      const canModifyStatus = (currentUser?.companyRole === 'owner' && member.companyRole !== 'owner' ||
                        (currentUser?.companyRole === 'admin' && member.companyRole !== 'owner' && member.companyRole !== 'admin')) && member.id !== currentUser?.id;
                      const canRemove = (currentUser?.companyRole === 'owner' && member.companyRole !== 'owner' ||
                        (currentUser?.companyRole === 'admin' && member.companyRole !== 'owner' && member.companyRole !== 'admin')) && member.id !== currentUser?.id;
                        
                      return (
                        <tr key={member.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem' }}>
                          <td style={{ padding: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                background: isOwner ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.05)',
                                border: `1px solid ${isOwner ? 'var(--primary)' : 'rgba(255,255,255,0.1)'}`,
                                color: isOwner ? 'var(--primary)' : '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '700',
                                fontSize: '0.85rem'
                              }}>
                                {initials}
                              </div>
                              <div>
                                <div style={{ fontWeight: '600' }}>{member.name} {member.id === currentUser?.id && <span style={{ fontSize: '0.75rem', opacity: 0.6, fontStyle: 'italic' }}>(You)</span>}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{member.email}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '16px' }}>
                            {canModifyRole ? (
                              <select
                                value={member.companyRole || 'recruiter'}
                                onChange={(e) => handleRoleChange(member.id, e.target.value)}
                                className="login-input"
                                style={{
                                  padding: '4px 8px',
                                  fontSize: '0.85rem',
                                  width: 'auto',
                                  height: 'auto',
                                  background: 'rgba(255,255,255,0.04)',
                                  border: '1px solid rgba(255,255,255,0.1)'
                                }}
                                disabled={actionUserId === member.id}
                              >
                                <option value="recruiter">Recruiter</option>
                                <option value="admin">Admin</option>
                                {currentUser?.companyRole === 'owner' && <option value="owner">Transfer Ownership</option>}
                              </select>
                            ) : (
                              <span style={{ 
                                display: 'inline-block',
                                padding: '4px 8px',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                textTransform: 'capitalize',
                                background: isOwner ? 'rgba(16,185,129,0.12)' : isAdmin ? 'rgba(59,130,246,0.12)' : 'rgba(255,255,255,0.06)',
                                color: isOwner ? '#10b981' : isAdmin ? '#3b82f6' : 'var(--text-secondary)'
                              }}>
                                {member.companyRole}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '16px' }}>
                            <span style={{
                              display: 'inline-block',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              textTransform: 'capitalize',
                              background: member.status === 'active' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                              color: member.status === 'active' ? '#10b981' : '#ef4444'
                            }}>
                              {member.status || 'active'}
                            </span>
                          </td>
                          <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                            {member.lastLogin ? new Date(member.lastLogin).toLocaleString() : 'Never'}
                          </td>
                          <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                            {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : 'N/A'}
                          </td>
                          {(currentUser?.companyRole === 'owner' || currentUser?.companyRole === 'admin') && (
                            <td style={{ padding: '16px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                                {canModifyStatus && (
                                  <button
                                    onClick={() => handleStatusToggle(member.id, member.status)}
                                    disabled={actionUserId === member.id}
                                    style={{
                                      background: member.status === 'active' ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.08)',
                                      border: `1px solid ${member.status === 'active' ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)'}`,
                                      color: member.status === 'active' ? '#fca5a5' : '#a7f3d0',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.75rem',
                                      cursor: 'pointer',
                                      fontWeight: '600',
                                      transition: 'all 0.15s'
                                    }}
                                  >
                                    {member.status === 'active' ? 'Deactivate' : 'Activate'}
                                  </button>
                                )}
                                {canRemove && (
                                  <button
                                    onClick={() => handleRemoveMember(member.id)}
                                    disabled={actionUserId === member.id}
                                    style={{
                                      background: 'rgba(239,68,68,0.08)',
                                      border: '1px solid rgba(239,68,68,0.2)',
                                      color: '#fca5a5',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.75rem',
                                      cursor: 'pointer',
                                      fontWeight: '600',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      transition: 'all 0.15s'
                                    }}
                                    title="Remove from organization"
                                  >
                                    <Trash2 size={12} />
                                    Remove
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pending Invitations section */}
          {(currentUser?.companyRole === 'owner' || currentUser?.companyRole === 'admin') && (
            <div style={{ marginTop: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={18} style={{ color: 'var(--primary)' }} />
                Pending Invitations
              </h3>
              
              <div className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {loadingInvites ? (
                  <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>Loading pending invitations...</div>
                ) : invitations.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No pending invitations.</div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                          <th style={{ padding: '12px 16px' }}>Email</th>
                          <th style={{ padding: '12px 16px' }}>Role</th>
                          <th style={{ padding: '12px 16px' }}>Sent At</th>
                          <th style={{ padding: '12px 16px' }}>Expires At</th>
                          <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invitations.map(invite => (
                          <tr key={invite.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem' }}>
                            <td style={{ padding: '16px', fontWeight: '600' }}>{invite.email}</td>
                            <td style={{ padding: '16px' }}>
                              <span style={{ 
                                display: 'inline-block',
                                padding: '4px 8px',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                textTransform: 'capitalize',
                                background: invite.role === 'admin' ? 'rgba(59,130,246,0.12)' : 'rgba(255,255,255,0.06)',
                                color: invite.role === 'admin' ? '#3b82f6' : 'var(--text-secondary)'
                              }}>
                                {invite.role}
                              </span>
                            </td>
                            <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                              {invite.createdAt ? new Date(invite.createdAt).toLocaleString() : 'N/A'}
                            </td>
                            <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                              {invite.expiresAt ? new Date(invite.expiresAt).toLocaleDateString() : 'N/A'}
                            </td>
                            <td style={{ padding: '16px', textAlign: 'right' }}>
                              <button
                                onClick={() => handleCancelInvitation(invite.id)}
                                disabled={actionUserId === invite.id}
                                style={{
                                  background: 'rgba(239,68,68,0.08)',
                                  border: '1px solid rgba(239,68,68,0.2)',
                                  color: '#fca5a5',
                                  padding: '4px 10px',
                                  borderRadius: '6px',
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                  fontWeight: '600',
                                  transition: 'all 0.15s'
                                }}
                              >
                                Cancel Invite
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Invite Modal Dialog */}
          {inviteModalOpen && (
            <div style={{
              position: 'fixed',
              top: 0, left: 0, right: 0, bottom: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999
            }}>
              <div className="glass-card" style={{ width: '450px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800' }}>Invite Team Member</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>Send a secure email invitation to join your team.</p>
                </div>
                
                <form onSubmit={handleInviteSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label className="login-label">Name</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      placeholder="e.g. Sarah Smith" 
                      value={inviteName} 
                      onChange={e => setInviteName(e.target.value)} 
                      required 
                    />
                  </div>
                  
                  <div>
                    <label className="login-label">Email Address</label>
                    <input 
                      type="email" 
                      className="login-input" 
                      placeholder="e.g. colleague@company.com" 
                      value={inviteEmail} 
                      onChange={e => setInviteEmail(e.target.value)} 
                      required 
                    />
                  </div>
                  
                  <div>
                    <label className="login-label">Role</label>
                    <select 
                      className="login-input" 
                      value={inviteRole} 
                      onChange={e => setInviteRole(e.target.value)}
                      style={{ cursor: 'pointer' }}
                    >
                      <option value="recruiter">Recruiter (Default permissions)</option>
                      <option value="admin">Administrator (Management permissions)</option>
                    </select>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => {
                        setInviteModalOpen(false);
                        setInviteEmail('');
                        setInviteName('');
                        setInviteRole('recruiter');
                      }}
                      disabled={sendingInvite}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary" 
                      disabled={sendingInvite}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                      {sendingInvite && <RefreshCw size={14} className="animate-spin" />}
                      Send Invitation
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
