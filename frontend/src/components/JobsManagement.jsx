import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, ExternalLink, ChevronDown, Search, X, Eye, CheckCircle, XCircle, Clock, FileText, Users, Star, Filter, RefreshCw, Globe, Archive, Send } from 'lucide-react';
import { apiCall } from '../utils/api.js';

const STATUS_CONFIG = {
  published: { label: 'Published', color: '#10b981', bg: '#f0fdf4', border: '#bbf7d0', icon: Globe },
  draft: { label: 'Draft', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', icon: Archive },
  closed: { label: 'Closed', color: '#ef4444', bg: '#fef2f2', border: '#fecaca', icon: XCircle },
};

const EMPTY_JOB = { title: '', company: '', department: '', location: '', type: 'Full-time', experience: 'Mid-level', salary: 'Negotiable', skills: '', description: '', responsibilities: '', status: 'draft' };
const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'];
const EXPERIENCES = ['Entry-level', 'Mid-level', 'Senior-level', 'Lead/Manager', 'Executive'];
const DEPARTMENTS = ['Engineering', 'Design', 'Data Science', 'Product', 'Marketing', 'Sales', 'Operations', 'HR'];

export default function JobsManagement({ addToast }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editJob, setEditJob] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);
  const [saving, setSaving] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [showAppsDrawer, setShowAppsDrawer] = useState(false);
  const [loadingApps, setLoadingApps] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [companySlug, setCompanySlug] = useState('');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiCall('/api/recruiter/jobs');
      setJobs(Array.isArray(data) ? data : []);
    } catch (e) {
      addToast(e.message || 'Failed to load jobs', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  useEffect(() => {
    (async () => {
      try {
        const data = await apiCall('/api/company/me');
        if (data && data.slug) {
          setCompanySlug(data.slug);
        }
      } catch (e) {
        console.warn('Failed to fetch company profile for routing:', e.message);
      }
    })();
  }, []);

  const openCreate = () => { setEditJob(null); setForm(EMPTY_JOB); setShowModal(true); };
  const openEdit = (job) => {
    setEditJob(job);
    setForm({
      title: job.title, company: job.company || '', department: job.department || '',
      location: job.location, type: job.type, experience: job.experience,
      salary: job.salary || 'Negotiable', skills: Array.isArray(job.skills) ? job.skills.join(', ') : '',
      description: job.description, responsibilities: Array.isArray(job.responsibilities) ? job.responsibilities.join('\n') : '',
      status: job.status || 'draft'
    });
    setShowModal(true);
  };

  const handleSave = async (publish = false) => {
    const finalStatus = publish ? 'published' : form.status;
    if (!form.title || !form.location || !form.description) {
      addToast('Title, location, and description are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...form,
        status: finalStatus,
        skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
        responsibilities: form.responsibilities.split('\n').map(r => r.trim()).filter(Boolean)
      };
      if (editJob) {
        await apiCall(`/api/jobs/${editJob.id}`, 'PUT', body);
        if (finalStatus !== editJob.status) await apiCall(`/api/careers/jobs/${editJob.id}/status`, 'PATCH', { status: finalStatus });
        addToast('Job updated successfully!', 'success');
      } else {
        await apiCall('/api/jobs', 'POST', body);
        addToast(publish ? 'Job published successfully!' : 'Job saved as draft!', 'success');
      }
      setShowModal(false);
      fetchJobs();
    } catch (e) {
      addToast(e.message || 'Failed to save job', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (jobId, newStatus) => {
    try {
      await apiCall(`/api/careers/jobs/${jobId}/status`, 'PATCH', { status: newStatus });
      addToast(`Job ${newStatus === 'published' ? 'published' : newStatus === 'closed' ? 'closed' : 'set to draft'}.`, 'success');
      fetchJobs();
    } catch (e) { addToast(e.message || 'Status update failed', 'error'); }
  };

  const handleDelete = async (jobId) => {
    try {
      await apiCall(`/api/jobs/${jobId}`, 'DELETE');
      addToast('Job deleted.', 'success');
      setDeleteConfirm(null);
      fetchJobs();
    } catch (e) { addToast(e.message || 'Delete failed', 'error'); }
  };

  const viewApplications = async (job) => {
    setSelectedJob(job);
    setShowAppsDrawer(true);
    setLoadingApps(true);
    try {
      const data = await apiCall(`/api/careers/applications?jobId=${job.id}`);
      setApplications(Array.isArray(data) ? data : []);
    } catch { addToast('Failed to load applications', 'error'); }
    finally { setLoadingApps(false); }
  };

  const updateAppStatus = async (appId, status) => {
    try {
      await apiCall(`/api/careers/applications/${appId}/status`, 'PATCH', { status });
      addToast(`Application ${status}.`, 'success');
      if (selectedJob) viewApplications(selectedJob);
    } catch (e) { addToast(e.message || 'Failed to update', 'error'); }
  };

  const filtered = jobs.filter(j => {
    const matchStatus = statusFilter === 'all' || j.status === statusFilter;
    const matchSearch = !search || j.title.toLowerCase().includes(search.toLowerCase()) || (j.company || '').toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const stats = {
    total: jobs.length,
    published: jobs.filter(j => j.status === 'published').length,
    draft: jobs.filter(j => j.status === 'draft').length,
    closed: jobs.filter(j => j.status === 'closed').length,
    totalApps: jobs.reduce((a, j) => a + (j.applicationCount || 0), 0)
  };

  const inp = (field, label, type = 'text', rows) => (
    <div>
      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '6px' }}>{label}</label>
      {rows ? (
        <textarea rows={rows} value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
          style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '0.9rem', color: '#1e293b', resize: 'vertical', outline: 'none', fontFamily: 'inherit' }}
          onFocus={e => e.currentTarget.style.borderColor = '#38bdf8'}
          onBlur={e => e.currentTarget.style.borderColor = '#e2e8f0'} />
      ) : (
        <input type={type} value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
          style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '0.9rem', color: '#1e293b', outline: 'none' }}
          onFocus={e => e.currentTarget.style.borderColor = '#38bdf8'}
          onBlur={e => e.currentTarget.style.borderColor = '#e2e8f0'} />
      )}
    </div>
  );

  const sel = (field, label, options) => (
    <div>
      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '6px' }}>{label}</label>
      <select value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
        style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '0.9rem', color: '#1e293b', outline: 'none', background: '#fff' }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#F7F8FA' }}>
      <div style={{ flex: 1, overflow: 'auto', padding: '32px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 900, color: '#1e293b', margin: 0 }}>Jobs Management</h1>
            <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: '0.9rem' }}>Create, publish, and manage job openings</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={fetchJobs} style={{ padding: '10px 16px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              <RefreshCw size={16} /> Refresh
            </button>
            <button onClick={openCreate} style={{ padding: '10px 24px', borderRadius: '10px', background: 'linear-gradient(135deg,#38bdf8,#0284c7)', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(56,189,248,0.3)' }}>
              <Plus size={18} /> Post New Job
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {[
            { label: 'Total Jobs', value: stats.total, color: '#6366f1', bg: '#ede9fe' },
            { label: 'Published', value: stats.published, color: '#10b981', bg: '#dcfce7' },
            { label: 'Drafts', value: stats.draft, color: '#f59e0b', bg: '#fef3c7' },
            { label: 'Closed', value: stats.closed, color: '#ef4444', bg: '#fee2e2' },
            { label: 'Applications', value: stats.totalApps, color: '#3b82f6', bg: '#dbeafe' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} style={{ background: '#fff', borderRadius: '14px', padding: '20px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color, marginBottom: '4px' }}>{value}</div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Filters Row */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            {['all', 'published', 'draft', 'closed'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                style={{ padding: '7px 18px', borderRadius: '100px', border: `1.5px solid ${statusFilter === s ? '#38bdf8' : '#e2e8f0'}`, background: statusFilter === s ? '#38bdf8' : '#fff', color: statusFilter === s ? '#fff' : '#475569', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem', textTransform: 'capitalize', transition: 'all 0.2s' }}>
                {s === 'all' ? `All (${stats.total})` : s}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '10px', background: '#fff', borderRadius: '10px', padding: '8px 14px', border: '1px solid #e2e8f0', maxWidth: '280px' }}>
            <Search size={16} color="#94a3b8" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search jobs..."
              style={{ border: 'none', outline: 'none', fontSize: '0.9rem', color: '#1e293b', background: 'transparent', width: '100%' }} />
            {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}><X size={14} /></button>}
          </div>
          <a href={`/company/${companySlug || 'vaultsphereai'}/careers`} target="_blank" rel="noreferrer" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none', padding: '8px 16px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: '8px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
            <ExternalLink size={14} /> View Careers Portal
          </a>
        </div>

        {/* Jobs Table */}
        {loading ? (
          <div style={{ background: '#fff', borderRadius: '16px', padding: '60px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <div style={{ width: '40px', height: '40px', border: '4px solid #e2e8f0', borderTopColor: '#38bdf8', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            <p style={{ color: '#64748b' }}>Loading jobs...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: '16px', padding: '60px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📋</div>
            <h3 style={{ color: '#1e293b', margin: '0 0 8px' }}>No jobs found</h3>
            <p style={{ color: '#64748b', margin: '0 0 20px' }}>{statusFilter !== 'all' ? 'No jobs with this status.' : 'Create your first job posting!'}</p>
            <button onClick={openCreate} style={{ padding: '10px 24px', borderRadius: '10px', background: '#38bdf8', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700 }}>+ Post New Job</button>
          </div>
        ) : (
          <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Job Title', 'Department', 'Location', 'Status', 'Applications', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid #e2e8f0' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(job => {
                  const sc = STATUS_CONFIG[job.status] || STATUS_CONFIG.draft;
                  const StatusIcon = sc.icon;
                  return (
                    <tr key={job.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.95rem', marginBottom: '2px' }}>{job.title}</div>
                        <div style={{ color: '#64748b', fontSize: '0.8rem' }}>{job.company}</div>
                      </td>
                      <td style={{ padding: '16px 20px', color: '#475569', fontSize: '0.875rem' }}>{job.department || '—'}</td>
                      <td style={{ padding: '16px 20px', color: '#475569', fontSize: '0.875rem' }}>{job.location}</td>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                          <select value={job.status} onChange={e => handleStatusChange(job.id, e.target.value)}
                            style={{ padding: '5px 28px 5px 10px', borderRadius: '100px', border: `1.5px solid ${sc.border}`, background: sc.bg, color: sc.color, fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', outline: 'none', appearance: 'none' }}>
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="closed">Closed</option>
                          </select>
                          <ChevronDown size={12} color={sc.color} style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                        </div>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <button onClick={() => viewApplications(job)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.color = '#6366f1'; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                          <Users size={14} /> {job.applicationCount || 0} Apps
                        </button>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button onClick={() => openEdit(job)} title="Edit" style={{ padding: '7px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', color: '#64748b', display: 'flex' }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#eff6ff'; e.currentTarget.style.color = '#3b82f6'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = '#64748b'; }}>
                            <Edit2 size={15} />
                          </button>
                          <a href={`/company/${companySlug || 'vaultsphereai'}/jobs/${job.id}`} target="_blank" rel="noreferrer" title="View on portal" style={{ padding: '7px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', color: '#64748b', display: 'flex', textDecoration: 'none' }}
                            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(56, 189, 248, 0.1)'; e.currentTarget.style.color = '#38bdf8'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = '#64748b'; }}>
                            <ExternalLink size={15} />
                          </a>
                          <button onClick={() => setDeleteConfirm(job.id)} title="Delete" style={{ padding: '7px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', color: '#64748b', display: 'flex' }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.color = '#ef4444'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = '#64748b'; }}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Create/Edit Job Modal ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '680px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 48px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '24px 28px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
              <h2 style={{ fontWeight: 900, color: '#1e293b', margin: 0, fontSize: '1.3rem' }}>{editJob ? 'Edit Job' : 'Post New Job'}</h2>
              <button onClick={() => setShowModal(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}><X size={16} /></button>
            </div>
            <div style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {inp('title', 'Job Title *')}
                {inp('company', 'Company *')}
                {sel('department', 'Department', DEPARTMENTS)}
                {inp('location', 'Location *')}
                {sel('type', 'Employment Type', TYPES)}
                {sel('experience', 'Experience Level', EXPERIENCES)}
                {sel('status', 'Initial Status', ['draft', 'published'])}
              </div>
              {inp('skills', 'Required Skills (comma-separated)')}
              {inp('description', 'Job Description *', 'text', 4)}
              {inp('responsibilities', 'Key Responsibilities (one per line)', 'text', 4)}
            </div>
            <div style={{ padding: '20px 28px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '12px', justifyContent: 'flex-end', position: 'sticky', bottom: 0, background: '#fff' }}>
              <button onClick={() => setShowModal(false)} style={{ padding: '10px 24px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              <button onClick={() => handleSave(false)} disabled={saving} style={{ padding: '10px 24px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer' }}>
                {editJob ? 'Save Changes' : '💾 Save Draft'}
              </button>
              {(!editJob || form.status !== 'published') && (
                <button onClick={() => handleSave(true)} disabled={saving} style={{ padding: '10px 24px', borderRadius: '10px', background: 'linear-gradient(135deg,#38bdf8,#0284c7)', color: '#fff', border: 'none', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Saving...' : '🌐 Publish Job'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Applications Drawer ── */}
      {showAppsDrawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }} onClick={() => setShowAppsDrawer(false)}>
          <div style={{ width: '520px', background: '#fff', height: '100%', overflow: 'auto', boxShadow: '-8px 0 32px rgba(0,0,0,0.1)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontWeight: 800, color: '#1e293b', margin: '0 0 4px', fontSize: '1.1rem' }}>Applications</h3>
                <p style={{ color: '#64748b', margin: 0, fontSize: '0.85rem' }}>{selectedJob?.title} · {applications.length} total</p>
              </div>
              <button onClick={() => setShowAppsDrawer(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
            </div>

            {loadingApps ? (
              <div style={{ padding: '60px', textAlign: 'center' }}>
                <div style={{ width: '36px', height: '36px', border: '3px solid #e2e8f0', borderTopColor: '#38bdf8', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
                <p style={{ color: '#64748b' }}>Loading applications...</p>
              </div>
            ) : applications.length === 0 ? (
              <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📭</div>
                <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#1e293b' }}>No applications yet</p>
                <p style={{ fontSize: '0.85rem' }}>Applications will appear here once candidates apply.</p>
              </div>
            ) : (
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {applications.map(app => {
                  const score = app.matchScore ?? 0;
                  const scoreColor = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
                  const statusBadge = { shortlisted: { bg: '#f0fdf4', color: '#10b981', label: '✓ Shortlisted' }, rejected: { bg: '#fef2f2', color: '#ef4444', label: '✗ Rejected' }, pending: { bg: '#fefce8', color: '#ca8a04', label: '● Pending' } }[app.status] || { bg: '#f1f5f9', color: '#64748b', label: app.status };
                  return (
                    <div key={app.id} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                        <div>
                          <p style={{ fontWeight: 800, color: '#1e293b', margin: '0 0 2px', fontSize: '0.95rem' }}>{app.fullName}</p>
                          <p style={{ color: '#64748b', margin: 0, fontSize: '0.8rem' }}>{app.email}{app.phone ? ` · ${app.phone}` : ''}</p>
                        </div>
                        <span style={{ padding: '4px 10px', borderRadius: '100px', background: statusBadge.bg, color: statusBadge.color, fontSize: '0.72rem', fontWeight: 700 }}>{statusBadge.label}</span>
                      </div>

                      {/* AI Score Bar */}
                      <div style={{ marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>AI Match Score</span>
                          <span style={{ fontWeight: 800, color: scoreColor, fontSize: '0.85rem' }}>{score}%</span>
                        </div>
                        <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '100px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${score}%`, background: scoreColor, borderRadius: '100px', transition: 'width 0.5s ease' }} />
                        </div>
                      </div>

                      {app.aiSummary && <p style={{ color: '#64748b', fontSize: '0.8rem', margin: '0 0 12px', lineHeight: 1.5, fontStyle: 'italic' }}>{app.aiSummary.substring(0, 120)}...</p>}

                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        {app.resumePath && <a href={app.resumePath} target="_blank" rel="noreferrer" style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 600, textDecoration: 'none', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '4px' }}><FileText size={13} /> Resume</a>}
                        {app.status !== 'shortlisted' && <button onClick={() => updateAppStatus(app.id, 'shortlisted')} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#10b981', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={13} /> Shortlist</button>}
                        {app.status !== 'rejected' && <button onClick={() => updateAppStatus(app.id, 'rejected')} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#ef4444', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '4px' }}><XCircle size={13} /> Reject</button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Delete Confirm ── */}
      {deleteConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '32px', maxWidth: '400px', width: '100%', textAlign: 'center', boxShadow: '0 20px 48px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🗑️</div>
            <h3 style={{ fontWeight: 800, color: '#1e293b', margin: '0 0 8px' }}>Delete this job?</h3>
            <p style={{ color: '#64748b', margin: '0 0 24px', fontSize: '0.9rem' }}>This action cannot be undone. All associated data will be permanently deleted.</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button onClick={() => setDeleteConfirm(null)} style={{ padding: '10px 24px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} style={{ padding: '10px 24px', borderRadius: '10px', background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } } * { box-sizing: border-box; }`}</style>
    </div>
  );
}
