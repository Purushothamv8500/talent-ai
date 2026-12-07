import React, { useState, useEffect } from 'react';
import { PlayCircle, Users, Clock, Settings, Eye, Edit2, Mail, Trash2 } from 'lucide-react';

export default function ExamSessions({ type, addToast }) {
  // Types: 'communication', 'technical', 'coding'
  
  const [sessions, setSessions] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSessionData, setNewSessionData] = useState({
    name: '',
    role: '',
    questions: 2,
    mcqs: 30,
    duration: 30,
    difficulty: 'Medium',
    status: 'Active'
  });

  // Sync session data based on the type when it changes
  useEffect(() => {
    const defaultSessions = [
      { id: 1, name: type === 'coding' ? 'Algorithm Challenge' : type === 'communication' ? 'Sales Speaking Round' : 'Frontend Engineer Test', role: type === 'coding' ? 'AI/ML Researcher' : type === 'communication' ? 'Sales Executive' : 'Frontend Developer', questions: type === 'coding' ? 2 : type === 'communication' ? 10 : 0, mcqs: type === 'technical' ? 30 : 0, duration: type === 'technical' ? 30 : type === 'coding' ? 60 : 20, difficulty: 'Medium', status: 'Active', candidates: 45 },
      { id: 2, name: type === 'coding' ? 'Backend Python Algorithms' : type === 'communication' ? 'General Fluency Round' : 'Backend System Design', role: type === 'coding' ? 'Backend Developer' : type === 'communication' ? 'Support Engineer' : 'Backend Developer', questions: type === 'coding' ? 3 : type === 'communication' ? 10 : 0, mcqs: type === 'technical' ? 30 : 0, duration: type === 'technical' ? 30 : type === 'coding' ? 60 : 20, difficulty: 'Hard', status: 'Active', candidates: 32 },
      { id: 3, name: type === 'coding' ? 'Frontend JS Challenges' : type === 'communication' ? 'Executive Communication Test' : 'Fullstack General', role: type === 'coding' ? 'Frontend Engineer' : type === 'communication' ? 'Product Manager' : 'Fullstack Developer', questions: type === 'coding' ? 2 : type === 'communication' ? 12 : 0, mcqs: type === 'technical' ? 20 : 0, duration: type === 'technical' ? 30 : type === 'coding' ? 60 : 20, difficulty: 'Medium', status: 'Draft', candidates: 0 },
    ];
    setSessions(defaultSessions);
  }, [type]);

  const getPageInfo = () => {
    switch (type) {
      case 'communication':
        return {
          title: 'Communication Exam Sessions',
          description: 'Manage exam sessions for the communication round',
        };
      case 'technical':
        return {
          title: 'Technical Assessment Exam Sessions',
          description: 'Manage exam sessions for the technical assessment round',
        };
      case 'coding':
        return {
          title: 'Coding Exam Sessions',
          description: 'Manage exam sessions for the coding round',
        };
      default:
        return {
          title: 'Exam Sessions',
          description: 'Manage exam sessions',
        };
    }
  };

  const info = getPageInfo();

  const handleOpenCreate = () => {
    setNewSessionData({
      name: '',
      role: '',
      questions: type === 'coding' ? 2 : type === 'communication' ? 10 : 0,
      mcqs: type === 'technical' ? 30 : 0,
      duration: type === 'technical' ? 30 : type === 'coding' ? 60 : 20,
      difficulty: 'Medium',
      status: 'Active'
    });
    setShowCreateModal(true);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!newSessionData.name.trim() || !newSessionData.role.trim()) {
      addToast('Please fill in all required fields.', 'error');
      return;
    }

    const newSession = {
      id: Date.now(),
      name: newSessionData.name.trim(),
      role: newSessionData.role.trim(),
      questions: type === 'technical' ? 0 : Number(newSessionData.questions),
      mcqs: type === 'technical' ? Number(newSessionData.mcqs) : 0,
      duration: Number(newSessionData.duration),
      difficulty: newSessionData.difficulty,
      status: newSessionData.status,
      candidates: 0
    };

    setSessions(prev => [...prev, newSession]);
    setShowCreateModal(false);
    addToast('New exam session created successfully!', 'success');
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this session?')) {
      setSessions(prev => prev.filter(s => s.id !== id));
      addToast('Session deleted successfully.', 'success');
    }
  };

  const renderTableHeader = () => {
    switch (type) {
      case 'communication':
        return (
          <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)' }}>
            <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Session Name</th>
            <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Role</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Questions</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Duration</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Actions</th>
          </tr>
        );
      case 'technical':
        return (
          <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)' }}>
            <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Session Name</th>
            <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Role</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>MCQs</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Duration</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Actions</th>
          </tr>
        );
      case 'coding':
        return (
          <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)' }}>
            <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Session Name</th>
            <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Role</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Questions</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Duration</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Difficulty</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</th>
            <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Actions</th>
          </tr>
        );
      default: return null;
    }
  };

  const renderTableRows = () => {
    if (sessions.length === 0) {
      return (
        <tr>
          <td colSpan={type === 'coding' ? 7 : 6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No sessions found. Create a session to begin.
          </td>
        </tr>
      );
    }

    return sessions.map(session => {
      return (
        <tr key={session.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
          <td style={{ padding: '16px 20px' }}>
            <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.95rem' }}>{session.name}</div>
          </td>
          <td style={{ padding: '16px 20px', color: 'var(--text-primary)', fontWeight: '600' }}>{session.role}</td>
          
          {type === 'communication' && (
            <>
              <td style={{ padding: '16px 20px', textAlign: 'center', fontWeight: '600', color: 'var(--text-primary)' }}>{session.questions}</td>
              <td style={{ padding: '16px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>{session.duration} Min</td>
            </>
          )}
          
          {type === 'technical' && (
            <>
              <td style={{ padding: '16px 20px', textAlign: 'center', fontWeight: '600', color: 'var(--text-primary)' }}>{session.mcqs}</td>
              <td style={{ padding: '16px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>{session.duration} Min</td>
            </>
          )}

          {type === 'coding' && (
            <>
              <td style={{ padding: '16px 20px', textAlign: 'center', fontWeight: '600', color: 'var(--text-primary)' }}>{session.questions}</td>
              <td style={{ padding: '16px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>{session.duration} Min</td>
              <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                <span className={`candidate-badge ${session.difficulty === 'Hard' ? 'red' : 'yellow'}`} style={{ fontSize: '0.7rem', textTransform: 'none', padding: '4px 10px' }}>
                  {session.difficulty}
                </span>
              </td>
            </>
          )}

          <td style={{ padding: '16px 20px', textAlign: 'center' }}>
            <span className={`candidate-badge ${session.status === 'Active' ? 'green' : 'yellow'}`} style={{ fontSize: '0.7rem', textTransform: 'none', padding: '4px 10px' }}>
              {session.status}
            </span>
          </td>
          
          <td style={{ padding: '16px 20px', textAlign: 'center' }}>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button className="icon-btn" title="View" onClick={() => addToast(`Viewing session: ${session.name}`, 'info')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <Eye size={16} />
              </button>
              <button className="icon-btn" title="Edit" onClick={() => addToast(`Editing session: ${session.name}`, 'info')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <Edit2 size={16} />
              </button>
              <button className="icon-btn" title="Invite Candidates" onClick={() => addToast('Invitation sent successfully!', 'success')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#3b82f6' }}>
                <Mail size={16} />
              </button>
              <button className="icon-btn" title="Delete" onClick={() => handleDelete(session.id)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                <Trash2 size={16} />
              </button>
            </div>
          </td>
        </tr>
      );
    });
  };

  // Dynamic calculations
  const totalSessions = sessions.length;
  const activeSessions = sessions.filter(s => s.status === 'Active').length;
  const totalCandidates = sessions.reduce((acc, s) => acc + (s.candidates || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>{info.title}</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{info.description}</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <PlayCircle size={18} />
          Create Session
        </button>
      </div>

      {/* Statistics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
            <Clock size={16} />
            <span style={{ fontSize: '0.85rem', fontWeight: '600', textTransform: 'uppercase' }}>Total Sessions</span>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-primary)' }}>{totalSessions}</div>
        </div>
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
            <Settings size={16} />
            <span style={{ fontSize: '0.85rem', fontWeight: '600', textTransform: 'uppercase' }}>Active Sessions</span>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#38bdf8' }}>{activeSessions}</div>
        </div>
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
            <Users size={16} />
            <span style={{ fontSize: '0.85rem', fontWeight: '600', textTransform: 'uppercase' }}>Total Candidates</span>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#3b82f6' }}>{totalCandidates}</div>
        </div>
      </div>

      {/* Sessions Table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="candidate-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              {renderTableHeader()}
            </thead>
            <tbody>
              {renderTableRows()}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE SESSION MODAL */}
      {showCreateModal && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }} onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{
            width: '520px',
            background: 'var(--bg-panel, #1e293b)',
            color: 'var(--text-primary, #f8fafc)',
            border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
            borderRadius: '16px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color, rgba(255,255,255,0.1))' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>Create Exam Session</h3>
              <button onClick={() => setShowCreateModal(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary, #94a3b8)' }}>&times;</button>
            </div>
            
            {/* Form */}
            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px' }}>
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary, #94a3b8)' }}>Session Name *</label>
                <input 
                  type="text" 
                  value={newSessionData.name} 
                  onChange={e => setNewSessionData({ ...newSessionData, name: e.target.value })} 
                  placeholder="e.g. Frontend Specialist Round"
                  required
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary, #f8fafc)', outline: 'none' }}
                />
              </div>

              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary, #94a3b8)' }}>Target Job Role *</label>
                <input 
                  type="text" 
                  value={newSessionData.role} 
                  onChange={e => setNewSessionData({ ...newSessionData, role: e.target.value })} 
                  placeholder="e.g. React Developer"
                  required
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary, #f8fafc)', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {type === 'technical' && (
                  <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary, #94a3b8)' }}>MCQs Count *</label>
                    <input 
                      type="number" 
                      min="5" max="100"
                      value={newSessionData.mcqs} 
                      onChange={e => setNewSessionData({ ...newSessionData, mcqs: Number(e.target.value) })}
                      required
                      style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary, #f8fafc)', outline: 'none' }}
                    />
                  </div>
                )}

                {type !== 'technical' && (
                  <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary, #94a3b8)' }}>Questions Count *</label>
                    <input 
                      type="number" 
                      min="1" max="50"
                      value={newSessionData.questions} 
                      onChange={e => setNewSessionData({ ...newSessionData, questions: Number(e.target.value) })}
                      required
                      style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary, #f8fafc)', outline: 'none' }}
                    />
                  </div>
                )}

                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary, #94a3b8)' }}>Duration (Minutes) *</label>
                  <input 
                    type="number" 
                    min="5" max="300"
                    value={newSessionData.duration} 
                    onChange={e => setNewSessionData({ ...newSessionData, duration: Number(e.target.value) })}
                    required
                    style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary, #f8fafc)', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {type === 'coding' && (
                  <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary, #94a3b8)' }}>Difficulty</label>
                    <select 
                      value={newSessionData.difficulty} 
                      onChange={e => setNewSessionData({ ...newSessionData, difficulty: e.target.value })}
                      style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', background: '#1e293b', color: 'var(--text-primary, #f8fafc)', outline: 'none', cursor: 'pointer' }}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                )}

                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px', gridColumn: type === 'coding' ? 'span 1' : 'span 2' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary, #94a3b8)' }}>Status</label>
                  <select 
                    value={newSessionData.status} 
                    onChange={e => setNewSessionData({ ...newSessionData, status: e.target.value })}
                    style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', background: '#1e293b', color: 'var(--text-primary, #f8fafc)', outline: 'none', cursor: 'pointer' }}
                  >
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px', borderTop: '1px solid var(--border-color, rgba(255,255,255,0.1))', paddingTop: '16px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)} style={{ cursor: 'pointer' }}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ cursor: 'pointer', background: 'var(--primary, #38bdf8)', border: 'none', color: 'white', fontWeight: 700 }}>Create Session</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
