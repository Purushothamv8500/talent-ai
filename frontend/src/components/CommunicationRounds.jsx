import React, { useState, useEffect } from 'react';
import { 
  FileText, PlayCircle, Plus, Trash2, Edit2, 
  Settings, Clock, Sparkles, MessageSquare, Check, X
} from 'lucide-react';
import { apiCall } from '../utils/api';

const INITIAL_TEMPLATES = [
  { 
    id: 1, 
    title: 'Standard Technical Fluency Check', 
    duration: 15, 
    passScore: 70, 
    questions: [
      { text: 'Introduce yourself and your background in software engineering.', category: 'Self Introduction' },
      { text: 'Tell me about a challenging technical problem you solved recently.', category: 'Problem Solving' },
      { text: 'Describe a situation where you had a conflict with a colleague and how you resolved it.', category: 'Behavioral' }
    ] 
  },
  { 
    id: 2, 
    title: 'VP of Product Speaking Screen', 
    duration: 20, 
    passScore: 80, 
    questions: [
      { text: 'Pitch a product you managed from conception to launch.', category: 'Experience' },
      { text: 'How do you prioritize features when resources are limited?', category: 'Leadership' },
      { text: 'Imagine your team disagrees with your roadmap direction. How do you align them?', category: 'Scenario Based' }
    ] 
  }
];

export default function CommunicationRounds({ addToast }) {
  const [activeTab, setActiveTab] = useState('templates'); // 'templates' | 'results'
  const [templates, setTemplates] = useState(INITIAL_TEMPLATES);
  const [results, setResults] = useState([]);
  const [loadingResults, setLoadingResults] = useState(true);

  // Drawer / modal states
  const [selectedResult, setSelectedResult] = useState(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  // Template Form State
  const [templateForm, setTemplateForm] = useState({
    title: '',
    duration: 15,
    passScore: 70,
    questions: [{ text: '', category: 'Self Introduction' }]
  });

  const categories = [
    'Self Introduction', 'Experience', 'Behavioral', 
    'Scenario Based', 'Leadership', 'Problem Solving'
  ];

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    setLoadingResults(true);
    try {
      const data = await apiCall('/api/communication/results');
      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingResults(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingTemplate(null);
    setTemplateForm({
      title: '',
      duration: 15,
      passScore: 70,
      questions: [{ text: '', category: 'Self Introduction' }]
    });
    setIsTemplateModalOpen(true);
  };

  const handleOpenEditModal = (tpl) => {
    setEditingTemplate(tpl);
    setTemplateForm({
      title: tpl.title,
      duration: tpl.duration,
      passScore: tpl.passScore,
      questions: tpl.questions.map(q => ({ ...q }))
    });
    setIsTemplateModalOpen(true);
  };

  const handleDeleteTemplate = (id) => {
    if (!window.confirm('Are you sure you want to delete this template?')) return;
    setTemplates(templates.filter(t => t.id !== id));
    if (addToast) addToast('Template deleted successfully.', 'success');
  };

  const handleQuestionTextChange = (idx, text) => {
    const updated = [...templateForm.questions];
    updated[idx].text = text;
    setTemplateForm({ ...templateForm, questions: updated });
  };

  const handleQuestionCategoryChange = (idx, cat) => {
    const updated = [...templateForm.questions];
    updated[idx].category = cat;
    setTemplateForm({ ...templateForm, questions: updated });
  };

  const handleAddQuestionField = () => {
    setTemplateForm({
      ...templateForm,
      questions: [...templateForm.questions, { text: '', category: 'Self Introduction' }]
    });
  };

  const handleRemoveQuestionField = (idx) => {
    const updated = templateForm.questions.filter((_, i) => i !== idx);
    setTemplateForm({ ...templateForm, questions: updated });
  };

  const handleSaveTemplate = (e) => {
    e.preventDefault();
    if (!templateForm.title.trim()) {
      if (addToast) addToast('Please enter a template title.', 'error');
      return;
    }
    const filteredQuestions = templateForm.questions.filter(q => q.text.trim());
    if (filteredQuestions.length === 0) {
      if (addToast) addToast('Please configure at least one question.', 'error');
      return;
    }

    if (editingTemplate) {
      // Edit mode
      setTemplates(templates.map(t => {
        if (t.id === editingTemplate.id) {
          return {
            ...t,
            title: templateForm.title,
            duration: templateForm.duration,
            passScore: templateForm.passScore,
            questions: filteredQuestions
          };
        }
        return t;
      }));
      if (addToast) addToast('Template updated successfully!', 'success');
    } else {
      // Create mode
      const newTpl = {
        id: Date.now(),
        title: templateForm.title,
        duration: templateForm.duration,
        passScore: templateForm.passScore,
        questions: filteredQuestions
      };
      setTemplates([newTpl, ...templates]);
      if (addToast) addToast('Template created successfully!', 'success');
    }
    setIsTemplateModalOpen(false);
  };

  return (
    <div className="communication-rounds" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>AI Communication Round</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Configure voice speaking templates, write scenario questions, and audit candidate fluency and confidence logs.</p>
      </div>

      {/* Tabs */}
      <div className="pipeline-tabs" style={{ margin: 0 }}>
        <button className={`pipeline-tab ${activeTab === 'templates' ? 'active' : ''}`} onClick={() => setActiveTab('templates')}>Interview Templates ({templates.length})</button>
        <button className={`pipeline-tab ${activeTab === 'results' ? 'active' : ''}`} onClick={() => setActiveTab('results')}>Candidate Results ({results.length})</button>
      </div>

      {/* TAB CONTENT: Templates CRUD */}
      {activeTab === 'templates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleOpenCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={16} /> Create Template
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
            {templates.map(tpl => (
              <div key={tpl.id} className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>{tpl.title}</h3>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="icon-btn" title="Edit Template" onClick={() => handleOpenEditModal(tpl)}><Edit2 size={14} /></button>
                    <button className="icon-btn" title="Delete Template" style={{ color: '#ef4444' }} onClick={() => handleDeleteTemplate(tpl.id)}><Trash2 size={14} /></button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', fontSize: '0.82rem', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', padding: '10px 14px', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={14} /> <span>{tpl.duration} mins duration</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Settings size={14} /> <span>Pass Score: {tpl.passScore}%</span>
                  </div>
                </div>

                <div>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-primary)' }}>Configure Questions ({tpl.questions.length}):</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {tpl.questions.map((q, idx) => (
                      <div key={idx} style={{ padding: '10px', borderRadius: '6px', background: 'rgba(0,0,0,0.08)', fontSize: '0.82rem', borderLeft: '3px solid var(--primary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Q{idx + 1} &bull; {q.category}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{q.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: Candidate Results list */}
      {activeTab === 'results' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {loadingResults ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Loading evaluation logs...</div>
          ) : results.length === 0 ? (
            <div className="glass-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              No AI evaluation records found. Candidates must complete a communication round to show reports.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
              {results.map(r => {
                const overallAvg = Math.round((r.communication_score + r.confidence_score + r.fluency_score + r.behavioral_score) / 4);
                return (
                  <div key={r.id} className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>{r.candidate_name}</h3>
                        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{r.job_title}</p>
                      </div>
                      <div style={{ 
                        width: '44px', 
                        height: '44px', 
                        borderRadius: '50%', 
                        border: '3px solid #10b981', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        fontWeight: '800',
                        color: '#10b981',
                        fontSize: '0.95rem'
                      }}>
                        {overallAvg}%
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.82rem' }}>
                      <div style={{ padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.05)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Fluency Score:</span>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>{r.fluency_score}%</div>
                      </div>
                      <div style={{ padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.05)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Grammar Score:</span>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>{r.behavioral_score || 85}%</div>
                      </div>
                      <div style={{ padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.05)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Confidence:</span>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>{r.confidence_score}%</div>
                      </div>
                      <div style={{ padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.05)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Relevance Score:</span>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>{r.communication_score}%</div>
                      </div>
                    </div>

                    <div style={{ fontSize: '0.82rem', padding: '10px', borderRadius: '6px', background: 'rgba(59, 130, 246, 0.05)', color: 'var(--text-primary)', borderLeft: '3px solid #3b82f6', lineHeight: '1.4' }}>
                      <strong>AI Summary:</strong> {r.ai_summary}
                    </div>

                    <button 
                      className="btn btn-secondary" 
                      onClick={() => setSelectedResult(r)}
                      style={{ padding: '8px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
                    >
                      <FileText size={14} /> View Full Report
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TEMPLATE CREATE / EDIT MODAL */}
      {isTemplateModalOpen && (
        <div className="modal-overlay" onClick={() => setIsTemplateModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '640px', background: '#FFFFFF', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '16px', boxShadow: 'var(--premium-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>
                {editingTemplate ? 'Edit Interview Template' : 'Create Interview Template'}
              </h3>
              <button onClick={() => setIsTemplateModalOpen(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>

            <form onSubmit={handleSaveTemplate} style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px', maxHeight: '65vh', overflowY: 'auto' }}>
              <div className="form-group">
                <label className="login-label">Template Title *</label>
                <input 
                  type="text" 
                  className="login-input" 
                  value={templateForm.title} 
                  onChange={e => setTemplateForm({ ...templateForm, title: e.target.value })} 
                  placeholder="e.g. Senior Developer Behavioral Check" 
                  required 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="login-label">Duration (minutes) *</label>
                  <input 
                    type="number" 
                    className="login-input" 
                    value={templateForm.duration} 
                    onChange={e => setTemplateForm({ ...templateForm, duration: Number(e.target.value) })} 
                    min="5" 
                    max="60" 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="login-label">Pass Score (%) *</label>
                  <input 
                    type="number" 
                    className="login-input" 
                    value={templateForm.passScore} 
                    onChange={e => setTemplateForm({ ...templateForm, passScore: Number(e.target.value) })} 
                    min="50" 
                    max="95" 
                    required 
                  />
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '800' }}>Questions List</h4>
                  <button type="button" className="btn btn-secondary" onClick={handleAddQuestionField} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>+ Add Question</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {templateForm.questions.map((q, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', background: 'rgba(0,0,0,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <input 
                          type="text" 
                          className="login-input" 
                          value={q.text} 
                          onChange={e => handleQuestionTextChange(idx, e.target.value)} 
                          placeholder={`Question ${idx + 1} text...`} 
                          required 
                        />
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Category:</span>
                          <select 
                            value={q.category} 
                            onChange={e => handleQuestionCategoryChange(idx, e.target.value)}
                            style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', background: '#FFFFFF', fontSize: '0.8rem', outline: 'none', cursor: 'pointer' }}
                          >
                            {categories.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      {templateForm.questions.length > 1 && (
                        <button type="button" onClick={() => handleRemoveQuestionField(idx)} style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '1.2rem', cursor: 'pointer', padding: '6px' }}>&times;</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsTemplateModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Template</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESULT DRAWER REPORT VIEW */}
      {selectedResult && (
        <div className="drawer-backdrop open" onClick={() => setSelectedResult(null)}>
          <div className="drawer-content" onClick={e => e.stopPropagation()} style={{ width: '560px', display: 'flex', flexDirection: 'column', height: '100%', background: '#FFFFFF', color: 'var(--text-primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.25rem', fontWeight: '800' }}>AI Evaluation Report</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{selectedResult.candidate_email}</span>
              </div>
              <button onClick={() => setSelectedResult(null)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>

            <div style={{ flexGrow: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              <div style={{ display: 'flex', justifyBetween: 'space-between', alignItems: 'center', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid #10b981', padding: '16px', borderRadius: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: '#10b981', fontWeight: '800', textTransform: 'uppercase' }}>Hiring recommendation</div>
                  <h4 style={{ margin: '4px 0 0 0', fontSize: '1.2rem', color: '#059669', fontWeight: '900' }}>Strong Fit &bull; Pass</h4>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#10b981' }}>
                  {Math.round((selectedResult.communication_score + selectedResult.confidence_score + selectedResult.fluency_score + selectedResult.behavioral_score) / 4)}%
                </div>
              </div>

              {/* Scores breakdown */}
              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: '800' }}>AI Metrics Analysis</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {[
                    { label: 'Speech-to-Text Fluency', value: `${selectedResult.fluency_score}%` },
                    { label: 'Grammar Accuracy', value: `${selectedResult.behavioral_score || 85}%` },
                    { label: 'Voice speaking Confidence', value: `${selectedResult.confidence_score}%` },
                    { label: 'Content Relevance score', value: `${selectedResult.communication_score}%` }
                  ].map((metric, i) => (
                    <div key={i} style={{ background: 'rgba(0,0,0,0.01)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{metric.label}</span>
                      <div style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-primary)', marginTop: '4px' }}>{metric.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Speech summary */}
              <div>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', fontWeight: '800' }}>Behavioral Insights Summary</h4>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', background: 'rgba(59, 130, 246, 0.03)', border: '1px solid rgba(59,130,246,0.1)', padding: '16px', borderRadius: '8px', lineHeight: '1.5' }}>
                  {selectedResult.ai_summary}
                </p>
              </div>

              {/* Transcript */}
              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: '800' }}>Audio Transcript Analysis</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {selectedResult.questions?.map((q, idx) => (
                    <div key={idx} style={{ padding: '16px', borderRadius: '8px', background: 'rgba(0,0,0,0.02)', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                        <PlayCircle size={16} style={{ color: 'var(--primary)' }} />
                        <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)' }}>Q{idx + 1}: {q}</span>
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', padding: '10px 12px', background: '#FFFFFF', borderLeft: '3px solid var(--border-color)', borderRadius: '4px', fontStyle: 'italic', lineHeight: '1.4' }}>
                        "{selectedResult.answers[idx] || 'No response recorded.'}"
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedResult(null)}>Close Report</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
