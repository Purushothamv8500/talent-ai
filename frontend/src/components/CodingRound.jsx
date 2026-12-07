import React, { useState } from 'react';
import { Terminal, Plus, Trash2, Cpu, Check, Play, Edit } from 'lucide-react';

export default function CodingRound({ addToast }) {
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'create' | 'submissions'
  const [editingChallenge, setEditingChallenge] = useState(null);

  // Challenges list
  const [challenges, setChallenges] = useState([
    { id: 1, title: 'Two Sum Map Resolution', difficulty: 'Easy', lang: ['JavaScript', 'Python', 'Java'], testCases: 3, passRate: 72, description: 'Given an array of integers, return indices of the two numbers such that they add up to a specific target.', timeLimit: 2000, memoryLimit: 128 },
    { id: 2, title: 'Binary Search Tree Optimization', difficulty: 'Medium', lang: ['C++', 'Java', 'Python'], testCases: 5, passRate: 64, description: 'Optimize lookup, insert, and delete runtimes inside a balanced Binary Search Tree sandbox.', timeLimit: 2500, memoryLimit: 256 },
    { id: 3, title: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', lang: ['JavaScript', 'C#', 'Python'], testCases: 4, passRate: 58, description: 'Find the length of the longest substring without repeating characters for a given string input.', timeLimit: 2000, memoryLimit: 128 },
    { id: 4, title: 'LRU Cache Design & Memory constraints', difficulty: 'Hard', lang: ['Java', 'C++', 'Python'], testCases: 6, passRate: 41, description: 'Design a data structure that follows the constraints of a Least Recently Used (LRU) cache with O(1) ops.', timeLimit: 3000, memoryLimit: 512 }
  ]);

  // Submissions state
  const [submissions, setSubmissions] = useState([
    { id: 101, name: 'Siddharth Roy', challenge: 'Two Sum Map Resolution', lang: 'JavaScript', runtime: '48ms', memory: '42.1MB', score: 100, status: 'Passed' },
    { id: 102, name: 'Neha Sharma', challenge: 'LRU Cache Design & Memory constraints', lang: 'Python', runtime: '112ms', memory: '56.4MB', score: 90, status: 'Passed' },
    { id: 103, name: 'Kiran Verma', challenge: 'Binary Search Tree Optimization', lang: 'Java', runtime: '88ms', memory: '48.9MB', score: 75, status: 'Passed' },
    { id: 104, name: 'Pooja Hegde', challenge: 'Longest Substring Without Repeating Characters', lang: 'JavaScript', runtime: '210ms', memory: '52.3MB', score: 30, status: 'Failed' }
  ]);

  // Form states for creating/editing challenge
  const [form, setForm] = useState({
    title: '',
    difficulty: 'Medium',
    languages: ['JavaScript', 'Python'],
    description: '',
    testCaseInput: '',
    testCaseOutput: '',
    hiddenInput: '',
    hiddenOutput: '',
    timeLimit: 2000, // ms
    memoryLimit: 128 // MB
  });

  const handleOpenCreate = () => {
    setEditingChallenge(null);
    setForm({
      title: '',
      difficulty: 'Medium',
      languages: ['JavaScript', 'Python'],
      description: '',
      testCaseInput: '',
      testCaseOutput: '',
      hiddenInput: '',
      hiddenOutput: '',
      timeLimit: 2000,
      memoryLimit: 128
    });
    setActiveTab('create');
  };

  const handleOpenEdit = (c) => {
    setEditingChallenge(c);
    setForm({
      title: c.title,
      difficulty: c.difficulty,
      languages: c.lang,
      description: c.description || '',
      testCaseInput: 'nums = [2,7,11,15], target = 9',
      testCaseOutput: '[0,1]',
      hiddenInput: 'nums = [3,2,4], target = 6',
      hiddenOutput: '[1,2]',
      timeLimit: c.timeLimit || 2000,
      memoryLimit: c.memoryLimit || 128
    });
    setActiveTab('create');
  };

  const handleSaveChallengeSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      addToast('Please provide a challenge title and description.', 'error');
      return;
    }
    if (form.languages.length === 0) {
      addToast('Please select at least one supported language.', 'error');
      return;
    }

    if (editingChallenge) {
      // Edit challenge mode
      setChallenges(challenges.map(c => {
        if (c.id === editingChallenge.id) {
          return {
            ...c,
            title: form.title,
            difficulty: form.difficulty,
            lang: form.languages,
            description: form.description,
            timeLimit: form.timeLimit,
            memoryLimit: form.memoryLimit
          };
        }
        return c;
      }));
      addToast('Coding challenge updated successfully!', 'success');
      setEditingChallenge(null);
    } else {
      // Create challenge mode
      const newChallenge = {
        id: Date.now(),
        title: form.title,
        difficulty: form.difficulty,
        lang: form.languages,
        testCases: form.testCaseInput ? 2 : 1,
        passRate: 100,
        description: form.description,
        timeLimit: form.timeLimit,
        memoryLimit: form.memoryLimit
      };
      setChallenges([newChallenge, ...challenges]);
      addToast('Coding challenge published successfully!', 'success');
    }
    
    // Reset form
    setForm({
      title: '',
      difficulty: 'Medium',
      languages: ['JavaScript', 'Python'],
      description: '',
      testCaseInput: '',
      testCaseOutput: '',
      hiddenInput: '',
      hiddenOutput: '',
      timeLimit: 2000,
      memoryLimit: 128
    });
    setActiveTab('list');
  };

  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to delete this challenge?')) return;
    setChallenges(challenges.filter(c => c.id !== id));
    addToast('Challenge deleted successfully.', 'success');
  };

  const handleLangToggle = (lang) => {
    setForm(prev => {
      const exists = prev.languages.includes(lang);
      const languages = exists 
        ? prev.languages.filter(l => l !== lang)
        : [...prev.languages, lang];
      return { ...prev, languages };
    });
  };

  return (
    <div className="coding-round" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>Coding Round Console</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Create sandbox coding challenges, set CPU runtime limit and RAM memory thresholds, and view compiler logs.</p>
      </div>

      {/* Tabs */}
      <div className="pipeline-tabs" style={{ margin: 0 }}>
        <button className={`pipeline-tab ${activeTab === 'list' ? 'active' : ''}`} onClick={() => setActiveTab('list')}>Challenges ({challenges.length})</button>
        <button className={`pipeline-tab ${activeTab === 'create' ? 'active' : ''}`} onClick={() => { if (editingChallenge) { setActiveTab('create'); } else { handleOpenCreate(); } }}>
          {editingChallenge ? 'Edit Challenge' : 'Create Challenge'}
        </button>
        <button className={`pipeline-tab ${activeTab === 'submissions' ? 'active' : ''}`} onClick={() => setActiveTab('submissions')}>Submissions ({submissions.length})</button>
      </div>

      {/* Tab: Challenges List */}
      {activeTab === 'list' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          {challenges.map(c => (
            <div key={c.id} className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ 
                  padding: '4px 10px', 
                  borderRadius: '12px', 
                  fontSize: '0.75rem', 
                  fontWeight: '700', 
                  textTransform: 'uppercase',
                  background: c.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.1)' : c.difficulty === 'Medium' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: c.difficulty === 'Easy' ? '#10b981' : c.difficulty === 'Medium' ? '#f59e0b' : '#ef4444'
                }}>{c.difficulty}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="icon-btn" title="Edit Challenge" onClick={() => handleOpenEdit(c)}><Edit size={14} /></button>
                  <button className="icon-btn" title="Delete Challenge" style={{ color: '#ef4444' }} onClick={() => handleDelete(c.id)}><Trash2 size={14} /></button>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>{c.title}</h3>
                <p style={{ margin: '0 0 12px 0', color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.4' }}>{c.description}</p>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {c.lang.map(l => (
                    <span key={l} style={{ fontSize: '0.72rem', padding: '3px 8px', borderRadius: '6px', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', fontWeight: '600' }}>{l}</span>
                  ))}
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>Sandbox Limits: <strong>{c.timeLimit || 2000}ms / {c.memoryLimit || 128}MB</strong></span>
                <span>Pass Rate: <strong style={{ color: c.passRate >= 60 ? '#10b981' : '#f59e0b' }}>{c.passRate}%</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Create / Edit Challenge */}
      {activeTab === 'create' && (
        <form onSubmit={handleSaveChallengeSubmit} className="glass-card p-6" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={22} style={{ color: 'var(--primary)' }} />
            {editingChallenge ? 'Edit Algorithmic Coding Challenge' : 'New Algorithmic Coding Challenge'}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '24px' }}>
            {/* Left Col */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="login-label">Challenge Title *</label>
                <input type="text" className="login-input" placeholder="e.g. Find First Non-Repeating Character" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
              </div>

              <div>
                <label className="login-label">Problem Description &amp; Specifications *</label>
                <textarea className="login-input" rows="8" placeholder="Write markdown problem statement, input formats, constraints, and examples..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label className="login-label">Visible Input Case</label>
                  <textarea className="login-input" rows="3" placeholder="Input values..." value={form.testCaseInput} onChange={e => setForm({ ...form, testCaseInput: e.target.value })} />
                </div>
                <div>
                  <label className="login-label">Visible Output Case</label>
                  <textarea className="login-input" rows="3" placeholder="Output match..." value={form.testCaseOutput} onChange={e => setForm({ ...form, testCaseOutput: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label className="login-label">Hidden Input Case</label>
                  <textarea className="login-input" rows="3" placeholder="Input values..." value={form.hiddenInput} onChange={e => setForm({ ...form, hiddenInput: e.target.value })} />
                </div>
                <div>
                  <label className="login-label">Hidden Output Case</label>
                  <textarea className="login-input" rows="3" placeholder="Output match..." value={form.hiddenOutput} onChange={e => setForm({ ...form, hiddenOutput: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Right Col */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label className="login-label">Difficulty Level</label>
                <select className="login-input" value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="login-label" style={{ marginBottom: '12px' }}>Supported Compiler Languages *</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {['JavaScript', 'Python', 'Java', 'C++', 'C#'].map(lang => (
                    <label key={lang} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
                      <input 
                        type="checkbox" 
                        checked={form.languages.includes(lang)}
                        onChange={() => handleLangToggle(lang)}
                        style={{ width: '16px', height: '16px', borderRadius: '4px', cursor: 'pointer' }}
                      />
                      {lang}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="login-label">Runtime Execution Time Limit (ms) *</label>
                <input type="number" className="login-input" value={form.timeLimit} onChange={e => setForm({ ...form, timeLimit: Number(e.target.value) })} required min="100" step="100" />
              </div>

              <div>
                <label className="login-label">Memory Sandbox Constraints (MB) *</label>
                <input type="number" className="login-input" value={form.memoryLimit} onChange={e => setForm({ ...form, memoryLimit: Number(e.target.value) })} required min="16" step="16" />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => { setEditingChallenge(null); setActiveTab('list'); }}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingChallenge ? 'Save Challenge' : 'Publish Challenge'}</button>
          </div>
        </form>
      )}

      {/* Tab: Submissions logs */}
      {activeTab === 'submissions' && (
        <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div className="table-responsive">
            <table className="candidate-table" style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Candidate</th>
                  <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Challenge</th>
                  <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Language</th>
                  <th style={{ padding: '16px 24px', textAlign: 'center', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Runtime</th>
                  <th style={{ padding: '16px 24px', textAlign: 'center', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Memory Used</th>
                  <th style={{ padding: '16px 24px', textAlign: 'center', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Compilation Score</th>
                  <th style={{ padding: '16px 24px', textAlign: 'center', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map(sub => (
                  <tr key={sub.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px 24px', fontWeight: '700', color: 'var(--text-primary)' }}>{sub.name}</td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-primary)', fontWeight: '600' }}>{sub.challenge}</td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>
                      <span style={{ fontSize: '0.8rem', padding: '3px 8px', borderRadius: '6px', background: 'rgba(0,0,0,0.05)', fontWeight: '600' }}>{sub.lang}</span>
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'center', color: 'var(--text-primary)', fontWeight: '500' }}>{sub.runtime}</td>
                    <td style={{ padding: '16px 24px', textAlign: 'center', color: 'var(--text-primary)', fontWeight: '500' }}>{sub.memory}</td>
                    <td style={{ padding: '16px 24px', textAlign: 'center', fontWeight: '700', color: sub.score >= 70 ? 'var(--success)' : '#ef4444' }}>{sub.score}%</td>
                    <td style={{ padding: '16px 24px', textAlign: 'center' }}>
                      <span style={{ 
                        padding: '4px 10px', 
                        borderRadius: '12px', 
                        fontSize: '0.78rem', 
                        fontWeight: '600', 
                        background: sub.status === 'Passed' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                        color: sub.status === 'Passed' ? '#10b981' : '#ef4444'
                      }}>{sub.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
