import React, { useState, useEffect } from 'react';
import { apiCall } from '../utils/api';
import { BookOpen, RefreshCw, Edit2, CheckCircle2, Download, Upload, Server } from 'lucide-react';

export default function QuestionBank({ addToast }) {
  const [activeTab, setActiveTab] = useState('communication'); // communication | technical | coding | categories
  const [bank, setBank] = useState({ communication: [], technical: [], coding: [], categories: [] });
  const [loading, setLoading] = useState(true);
  
  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [genForm, setGenForm] = useState({
    role: 'Frontend Developer',
    skills: 'React, JavaScript, TypeScript',
    experience: '3 Years',
    difficulty: 'Medium',
    commCount: 10,
    techCount: 30,
    codingCount: 2
  });

  const fetchBank = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/api/questions');
      setBank(data);
    } catch (err) {
      console.error(err);
      addToast('Failed to load Question Bank', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBank();
  }, []);

  const handleGenerateQuestions = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    try {
      const payload = {
        ...genForm,
        skills: genForm.skills.split(',').map(s => s.trim())
      };
      const generated = await apiCall('/api/questions/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      // Immediately save to DB
      await apiCall('/api/questions/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(generated)
      });

      addToast('Questions generated and added to bank successfully!', 'success');
      setShowGenerateModal(false);
      fetchBank();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) return <div className="p-8">Loading Question Bank...</div>;

  return (
    <div className="question-bank" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>AI Question Bank</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Manage dynamically generated questions based on Job Roles, Skills, and Difficulty.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Upload size={16} /> Import
          </button>
          <button className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Download size={16} /> Export
          </button>
          <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => setShowGenerateModal(true)}>
            <Server size={16} /> Generate Questions
          </button>
        </div>
      </div>

      <div className="pipeline-tabs" style={{ margin: 0 }}>
        <button className={`pipeline-tab ${activeTab === 'communication' ? 'active' : ''}`} onClick={() => setActiveTab('communication')}>Communication Questions ({bank.communication?.length || 0})</button>
        <button className={`pipeline-tab ${activeTab === 'technical' ? 'active' : ''}`} onClick={() => setActiveTab('technical')}>Technical MCQs ({bank.technical?.length || 0})</button>
        <button className={`pipeline-tab ${activeTab === 'coding' ? 'active' : ''}`} onClick={() => setActiveTab('coding')}>Coding Questions ({bank.coding?.length || 0})</button>
        <button className={`pipeline-tab ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}>Question Categories</button>
      </div>

      <div className="glass-card" style={{ padding: '24px' }}>
        {activeTab === 'communication' && (
          <div className="table-responsive">
            <table className="candidate-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Question</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Category</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Difficulty</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Role</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bank.communication?.map((q, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-primary)' }}>{q.question}</td>
                    <td style={{ padding: '12px 16px' }}><span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>{q.category}</span></td>
                    <td style={{ padding: '12px 16px' }}>{q.difficulty}</td>
                    <td style={{ padding: '12px 16px' }}>{q.role}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button className="icon-btn"><Edit2 size={14} /></button>
                    </td>
                  </tr>
                ))}
                {bank.communication?.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>No questions generated yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'technical' && (
          <div className="table-responsive">
            <table className="candidate-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Question</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Options</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Category</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Difficulty</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bank.technical?.map((q, i) => {
                  let options = [];
                  try { options = typeof q.options === 'string' ? JSON.parse(q.options) : q.options; } catch(e){}
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-primary)' }}>{q.question}</td>
                      <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <ul style={{ margin: 0, paddingLeft: '16px' }}>
                          {options.map((opt, idx) => (
                            <li key={idx} style={{ color: opt === q.correct_answer ? '#10b981' : 'inherit', fontWeight: opt === q.correct_answer ? '700' : 'normal' }}>{opt}</li>
                          ))}
                        </ul>
                      </td>
                      <td style={{ padding: '12px 16px' }}><span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>{q.category}</span></td>
                      <td style={{ padding: '12px 16px' }}>{q.difficulty}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        <button className="icon-btn"><Edit2 size={14} /></button>
                      </td>
                    </tr>
                  )
                })}
                {bank.technical?.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>No questions generated yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'coding' && (
          <div className="table-responsive">
            <table className="candidate-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Title</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Role / Skills</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Difficulty</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bank.coding?.map((q, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                      <div>{q.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'normal', marginTop: '4px' }}>{q.description}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontSize: '0.8rem' }}>{q.role}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>{q.difficulty}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button className="icon-btn"><Edit2 size={14} /></button>
                    </td>
                  </tr>
                ))}
                {bank.coding?.length === 0 && <tr><td colSpan="4" style={{ textAlign: 'center', padding: '20px' }}>No questions generated yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'categories' && (
          <div style={{ padding: '20px' }}>
            <h3 style={{ marginTop: 0 }}>Communication Categories</h3>
            <ul><li>Behavioral, Leadership, Situational, Teamwork, Communication, Problem Solving, Technical Communication</li></ul>
            <h3>Technical Categories</h3>
            <ul><li>Frontend, Backend, Full Stack, AI/ML, DevOps, Cloud, Data Science, Cyber Security</li></ul>
            <h3>Coding Categories</h3>
            <ul><li>Arrays, Strings, Linked Lists, Trees, Graphs, Dynamic Programming, System Design</li></ul>
          </div>
        )}
      </div>

      {showGenerateModal && (
        <div className="modal-overlay" onClick={() => setShowGenerateModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '540px', background: '#FFFFFF', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '16px', boxShadow: 'var(--premium-shadow)', padding: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Server size={20} /> AI Question Generator
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px', lineHeight: '1.4' }}>
              Generate highly targeted assessment questions automatically based on role and skills.
            </p>
            
            <form onSubmit={handleGenerateQuestions} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="login-label">Job Role</label>
                <input type="text" className="login-input" value={genForm.role} onChange={e => setGenForm({...genForm, role: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="login-label">Skills (Comma separated)</label>
                <input type="text" className="login-input" value={genForm.skills} onChange={e => setGenForm({...genForm, skills: e.target.value})} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="login-label">Experience Level</label>
                  <input type="text" className="login-input" value={genForm.experience} onChange={e => setGenForm({...genForm, experience: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label className="login-label">Difficulty</label>
                  <select className="login-input" value={genForm.difficulty} onChange={e => setGenForm({...genForm, difficulty: e.target.value})}>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                <div className="form-group">
                  <label className="login-label">Comm. Qty</label>
                  <input type="number" className="login-input" value={genForm.commCount} onChange={e => setGenForm({...genForm, commCount: Number(e.target.value)})} min="1" max="20" />
                </div>
                <div className="form-group">
                  <label className="login-label">Tech MCQ Qty</label>
                  <input type="number" className="login-input" value={genForm.techCount} onChange={e => setGenForm({...genForm, techCount: Number(e.target.value)})} min="5" max="50" />
                </div>
                <div className="form-group">
                  <label className="login-label">Coding Qty</label>
                  <input type="number" className="login-input" value={genForm.codingCount} onChange={e => setGenForm({...genForm, codingCount: Number(e.target.value)})} min="1" max="5" />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowGenerateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isGenerating}>
                  {isGenerating ? <><RefreshCw className="spin" size={16} /> Generating...</> : 'Generate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
