import React, { useState, useEffect } from 'react';
import { 
  Plus, Edit2, Copy, Trash2, Users, Eye, Search, 
  Settings, Clock, CheckCircle, Award, BarChart2, Globe
} from 'lucide-react';
import { apiCall } from '../utils/api';

export default function AssessmentCenter({ jobs, candidates, addToast }) {
  const [activeTab, setActiveTab] = useState('assessments'); // 'assessments' | 'results'
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form States
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  
  const [formData, setFormData] = useState({
    title: '',
    job_id: '',
    duration_minutes: 60,
    mcq_count: 30,
    mcq_type: 'MCQ', // MCQ | Multi Select | True False | Short Answer
    coding_difficulty: 'Medium',
    coding_count: 2,
    tech_pass_pct: 70,
    coding_pass_pct: 70,
    overall_pass_pct: 75,
    randomize_questions: true,
    status: 'active',
    // New AI gen fields
    role: '',
    skills: '',
    experience: '3 Years',
    difficulty: 'Medium',
    mappedIds: null
  });

  const [assignData, setAssignData] = useState({ candidateId: '' });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState(null);
  const [step, setStep] = useState(1); // 1 = Config, 2 = Review

  // Results & pass rate metrics
  const [submissionStats, setSubmissionStats] = useState([
    { candidateName: 'Siddharth Roy', email: 'siddharth@example.com', score: 88, status: 'Passed', date: '2026-06-08' },
    { candidateName: 'Neha Sharma', email: 'neha@example.com', score: 94, status: 'Passed', date: '2026-06-09' },
    { candidateName: 'Aditi Rao', email: 'aditi.rao@example.com', score: 87, status: 'Passed', date: '2026-06-09' },
    { candidateName: 'Meera Nair', email: 'meera.nair@example.com', score: 45, status: 'Failed', date: '2026-06-03' }
  ]);

  useEffect(() => {
    fetchAssessments();
  }, []);

  const fetchAssessments = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/api/assessments');
      setAssessments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingAssessment(null);
    setFormData({
      title: '',
      job_id: jobs.length > 0 ? jobs[0].id : '',
      duration_minutes: 60,
      mcq_count: 30,
      mcq_type: 'MCQ',
      coding_difficulty: 'Medium',
      coding_count: 2,
      tech_pass_pct: 70,
      coding_pass_pct: 70,
      overall_pass_pct: 75,
      randomize_questions: true,
      status: 'active',
      role: '',
      skills: '',
      experience: '3 Years',
      difficulty: 'Medium',
      mappedIds: null
    });
    setGeneratedQuestions(null);
    setStep(1);
    setShowFormModal(true);
  };

  const handleOpenEdit = (a) => {
    setEditingAssessment(a);
    setFormData({
      title: a.title,
      job_id: a.job_id || '',
      duration_minutes: a.duration_minutes || 60,
      mcq_count: a.mcq_count || 30,
      mcq_type: a.mcq_type || 'MCQ',
      coding_difficulty: a.coding_difficulty || 'Medium',
      coding_count: a.coding_count || 2,
      tech_pass_pct: a.tech_pass_pct || 70,
      coding_pass_pct: a.coding_pass_pct || 70,
      overall_pass_pct: a.overall_pass_pct || 75,
      randomize_questions: a.randomize_questions !== undefined ? a.randomize_questions : true,
      status: a.status || 'active'
    });
    setShowFormModal(true);
  };

  const handleGenerateQuestions = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    try {
      const payload = {
        role: formData.role || jobs.find(j => j.id == formData.job_id)?.title || 'Developer',
        skills: formData.skills ? formData.skills.split(',').map(s=>s.trim()) : ['React', 'Node.js'],
        experience: formData.experience,
        difficulty: formData.difficulty,
        commCount: 10,
        techCount: formData.mcq_count,
        codingCount: formData.coding_count
      };
      
      const generated = await apiCall('/api/questions/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      setGeneratedQuestions(generated);
      setStep(2);
      addToast('Questions generated successfully! Review below.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFormSubmit = async () => {
    try {
      // 1. Save questions to DB
      const saveRes = await apiCall('/api/questions/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(generatedQuestions)
      });

      const finalData = {
        ...formData,
        mappedIds: saveRes.mappedIds
      };

      if (editingAssessment) {
        await apiCall(`/api/assessments/${editingAssessment.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(finalData)
        });
        addToast('Assessment updated successfully!', 'success');
      } else {
        await apiCall('/api/assessments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(finalData)
        });
        addToast('Assessment template created successfully!', 'success');
      }
      setShowFormModal(false);
      fetchAssessments();
    } catch (err) {
      addToast(err.message || 'Action failed', 'error');
    }
  };

  const handleTogglePublish = async (a) => {
    const nextStatus = a.status === 'active' ? 'inactive' : 'active';
    try {
      await apiCall(`/api/assessments/${a.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...a,
          status: nextStatus
        })
      });
      addToast(nextStatus === 'active' ? 'Assessment template published!' : 'Assessment template unpublished.', 'success');
      fetchAssessments();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDuplicate = async (id) => {
    try {
      await apiCall(`/api/assessments/${id}/duplicate`, { method: 'POST' });
      fetchAssessments();
      addToast('Assessment template duplicated successfully!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this assessment?')) return;
    try {
      await apiCall(`/api/assessments/${id}`, { method: 'DELETE' });
      fetchAssessments();
      addToast('Assessment deleted successfully.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssessment || !assignData.candidateId) return;
    
    try {
      await apiCall(`/api/assessments/${selectedAssessment.id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: assignData.candidateId })
      });
      setShowAssignModal(false);
      setAssignData({ candidateId: '' });
      addToast('Assessment assigned successfully!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const passRateVal = Math.round((submissionStats.filter(s => s.status === 'Passed').length / submissionStats.length) * 100);

  if (loading) return <div className="p-8">Loading Assessment Center...</div>;

  return (
    <div className="assessment-center" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>Technical Assessment Center</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Create, publish, and edit coding and MCQ evaluation benchmarks, and monitor question analysis rates.</p>
      </div>

      {/* Tabs */}
      <div className="pipeline-tabs" style={{ margin: 0 }}>
        <button className={`pipeline-tab ${activeTab === 'assessments' ? 'active' : ''}`} onClick={() => setActiveTab('assessments')}>Assessments Templates ({assessments.length})</button>
        <button className={`pipeline-tab ${activeTab === 'results' ? 'active' : ''}`} onClick={() => setActiveTab('results')}>Results &amp; Statistics</button>
      </div>

      {/* TAB CONTENT: Assessments CRUD */}
      {activeTab === 'assessments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleOpenCreate} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={16} /> Create Assessment
            </button>
          </div>

          <div className="candidate-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="candidate-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Assessment Title</th>
                  <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Job Role</th>
                  <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Configuration</th>
                  <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Passing Criteria</th>
                  <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Randomized</th>
                  <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</th>
                  <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assessments.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>No assessments configured. Create one to begin.</td>
                  </tr>
                ) : (
                  assessments.map(a => {
                    const jobObj = jobs.find(j => j.id === a.job_id);
                    return (
                      <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.92rem' }}>{a.title}</td>
                        <td style={{ padding: '16px 20px', color: 'var(--text-primary)', fontWeight: '600' }}>{jobObj ? jobObj.title : 'General Practice'}</td>
                        <td style={{ padding: '16px 20px' }}>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            <Clock size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                            <span>{a.duration_minutes}m duration &bull; {a.mcq_count} {a.mcq_type || 'MCQ'}s &bull; {a.coding_count} {a.coding_difficulty} Code</span>
                          </div>
                        </td>
                        <td style={{ padding: '16px 20px' }}>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            Tech: {a.tech_pass_pct}% | Code: {a.coding_pass_pct}% | Overall: {a.overall_pass_pct}%
                          </div>
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: a.randomize_questions !== false ? '#10b981' : 'var(--text-muted)' }}>
                            {a.randomize_questions !== false ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                          <button 
                            onClick={() => handleTogglePublish(a)}
                            className={`candidate-badge ${a.status === 'active' ? 'green' : 'gray'}`}
                            style={{ border: 'none', cursor: 'pointer', outline: 'none' }}
                          >
                            {a.status === 'active' ? 'Published' : 'Draft'}
                          </button>
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                            <button className="icon-btn" title="Assign Candidate" onClick={() => { setSelectedAssessment(a); setShowAssignModal(true); }}><Users size={14} /></button>
                            <button className="icon-btn" title="Edit Template" onClick={() => handleOpenEdit(a)}><Edit2 size={14} /></button>
                            <button className="icon-btn" title="Duplicate Template" onClick={() => handleDuplicate(a.id)}><Copy size={14} /></button>
                            <button className="icon-btn" title="Delete Template" style={{ color: '#ef4444' }} onClick={() => handleDelete(a.id)}><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Results & Statistics */}
      {activeTab === 'results' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Summary stats row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
            <div className="glass-card p-6" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                <Award size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Overall Pass Rate</span>
                <div style={{ fontSize: '1.6rem', fontWeight: '900', color: 'var(--text-primary)', marginTop: '4px' }}>{passRateVal}%</div>
              </div>
            </div>

            <div className="glass-card p-6" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                <CheckCircle size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Total Submissions</span>
                <div style={{ fontSize: '1.6rem', fontWeight: '900', color: 'var(--text-primary)', marginTop: '4px' }}>{submissionStats.length} Candidates</div>
              </div>
            </div>

            <div className="glass-card p-6" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
                <BarChart2 size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Avg Tech score</span>
                <div style={{ fontSize: '1.6rem', fontWeight: '900', color: 'var(--text-primary)', marginTop: '4px' }}>82.5%</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '24px' }}>
            {/* Candidates score table */}
            <div className="glass-card" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Candidate Technical Scores</h3>
              <div className="table-responsive">
                <table className="candidate-table" style={{ borderCollapse: 'collapse', width: '100%' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Candidate</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Score</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Status</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Completed Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissionStats.map((sub, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.88rem' }}>{sub.candidateName}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{sub.email}</div>
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '800', color: sub.score >= 70 ? '#10b981' : '#ef4444' }}>{sub.score}%</td>
                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                          <span style={{ 
                            padding: '3px 8px', 
                            borderRadius: '10px', 
                            fontSize: '0.72rem', 
                            fontWeight: '600',
                            background: sub.status === 'Passed' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                            color: sub.status === 'Passed' ? '#10b981' : '#ef4444'
                          }}>{sub.status}</span>
                        </td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{sub.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Question analysis */}
            <div className="glass-card" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Question Analysis</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.4' }}>Breakdown of candidate success rate per question category inside active assessments.</p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {[
                  { name: 'JavaScript Framework Hooks', rate: 94, state: 'Easiest' },
                  { name: 'Node.js Event Loop Streams', rate: 76, state: 'Medium' },
                  { name: 'SQL Query Joins & Indexing', rate: 64, state: 'Medium' },
                  { name: 'AWS Memory Heap Profiling', rate: 38, state: 'Hardest' }
                ].map((q, idx) => (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: '600', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--text-primary)' }}>{q.name}</span>
                      <span style={{ color: q.rate >= 80 ? '#10b981' : q.rate >= 60 ? '#f59e0b' : '#ef4444' }}>{q.rate}% Pass</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.03)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${q.rate}%`, height: '100%', background: q.rate >= 80 ? '#10b981' : q.rate >= 60 ? '#f59e0b' : '#ef4444', borderRadius: '3px' }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT ASSESSMENT MODAL */}
      {showFormModal && (
        <div className="modal-overlay" onClick={() => setShowFormModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '640px', background: '#FFFFFF', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '16px', boxShadow: 'var(--premium-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>
                {editingAssessment ? 'Edit AI Assessment' : 'Create AI Assessment Template'}
              </h3>
              <button onClick={() => setShowFormModal(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>

            {step === 1 ? (
              <form onSubmit={handleGenerateQuestions} style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px', maxHeight: '65vh', overflowY: 'auto' }}>
                <div className="form-group">
                  <label className="login-label">Assessment Title *</label>
                  <input 
                    type="text" 
                    className="login-input" 
                    value={formData.title} 
                    onChange={e => setFormData({ ...formData, title: e.target.value })} 
                    placeholder="e.g. Senior Frontend Assessment" 
                    required 
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="login-label">Target Job Role *</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={formData.role} 
                      onChange={e => setFormData({ ...formData, role: e.target.value })} 
                      placeholder="e.g. Frontend Developer" 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="login-label">Experience Level *</label>
                    <input 
                      type="text" 
                      className="login-input" 
                      value={formData.experience} 
                      onChange={e => setFormData({ ...formData, experience: e.target.value })} 
                      placeholder="e.g. 3 Years" 
                      required 
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="login-label">Required Skills (Comma Separated) *</label>
                  <input 
                    type="text" 
                    className="login-input" 
                    value={formData.skills} 
                    onChange={e => setFormData({ ...formData, skills: e.target.value })} 
                    placeholder="e.g. React, JavaScript, TypeScript" 
                    required 
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="login-label">Difficulty</label>
                    <select className="login-input" value={formData.difficulty} onChange={e => setFormData({ ...formData, difficulty: e.target.value })}>
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="login-label">Duration (Minutes) *</label>
                    <input type="number" className="login-input" value={formData.duration_minutes} onChange={e => setFormData({ ...formData, duration_minutes: Number(e.target.value) })} min="30" max="180" required />
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: '800' }}>Question Configuration</h4>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                    <div className="form-group">
                      <label className="login-label">MCQ Count</label>
                      <input type="number" className="login-input" value={formData.mcq_count} onChange={e => setFormData({ ...formData, mcq_count: Number(e.target.value) })} min="5" max="100" required />
                    </div>
                    <div className="form-group">
                      <label className="login-label">Coding Question Count</label>
                      <input type="number" className="login-input" value={formData.coding_count} onChange={e => setFormData({ ...formData, coding_count: Number(e.target.value) })} min="1" max="5" required />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={isGenerating}>
                    {isGenerating ? 'Generating...' : 'Generate Assessment'}
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px', maxHeight: '65vh', overflowY: 'auto' }}>
                <h4 style={{ margin: 0 }}>Review Generated Questions</h4>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Generated {generatedQuestions?.communication?.length} Comm, {generatedQuestions?.technical?.length} Tech, {generatedQuestions?.coding?.length} Coding questions.
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <strong>Sample Technical Question:</strong>
                  <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px', fontSize: '0.85rem' }}>
                    {generatedQuestions?.technical?.[0]?.question}
                  </div>
                  <strong>Sample Coding Question:</strong>
                  <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px', fontSize: '0.85rem' }}>
                    {generatedQuestions?.coding?.[0]?.title} - {generatedQuestions?.coding?.[0]?.description}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>Back</button>
                  <button type="button" className="btn btn-primary" onClick={handleFormSubmit}>Save Template</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ASSIGN ASSESSMENT TO CANDIDATE MODAL */}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '480px', background: '#FFFFFF', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '16px', boxShadow: 'var(--premium-shadow)', padding: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', margin: '0 0 12px 0' }}>Assign Assessment Link</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px', lineHeight: '1.4' }}>
              Assigning: <strong>{selectedAssessment?.title}</strong>
            </p>
            
            <form onSubmit={handleAssignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="form-group">
                <label className="login-label">Select Shortlisted Candidate</label>
                <select 
                  className="login-input" 
                  value={assignData.candidateId} 
                  onChange={e => setAssignData({ candidateId: e.target.value })} 
                  required
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">-- Choose Candidate --</option>
                  {candidates.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Assign Assessment</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
