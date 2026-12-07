import { useState, useEffect } from 'react';
import { apiCall } from '../utils/api';
import {
  CheckCircle2, XCircle, Clock, AlertTriangle, RefreshCw,
  Search, ChevronDown, ChevronUp, BarChart2, Eye
} from 'lucide-react';

function ScorePill({ score, label, color }) {
  if (score === null || score === undefined) {
    return (
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: '600' }}>—</div>
        {label && <div style={{ fontSize: '0.65rem', color: '#cbd5e1', marginTop: '2px' }}>{label}</div>}
      </div>
    );
  }
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '0.95rem', fontWeight: '800', color }}>
        {score}%
      </div>
      {label && <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: '2px' }}>{label}</div>}
    </div>
  );
}

function StatusBadge({ status, passed }) {
  let bg, color, text;
  if (status === 'completed' || passed === true) {
    bg = 'rgba(16,185,129,0.1)'; color = '#10b981'; text = status === 'completed' ? 'Completed' : 'Passed';
  } else if (passed === false) {
    bg = 'rgba(239,68,68,0.1)'; color = '#ef4444'; text = 'Failed';
  } else if (status === 'started') {
    bg = 'rgba(245,158,11,0.1)'; color = '#f59e0b'; text = 'In Progress';
  } else {
    bg = 'rgba(148,163,184,0.1)'; color = '#94a3b8'; text = 'Pending';
  }
  return (
    <span style={{
      background: bg, color, padding: '3px 10px', borderRadius: '20px',
      fontSize: '0.72rem', fontWeight: '700', whiteSpace: 'nowrap'
    }}>
      {text}
    </span>
  );
}

function OverallScore({ score, threshold }) {
  if (score === null || score === undefined) {
    return <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: '600' }}>Pending</span>;
  }
  const passed = score >= threshold;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
      <div style={{
        width: '44px', height: '44px', borderRadius: '50%',
        background: passed ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.08)',
        border: `2px solid ${passed ? '#10b981' : '#ef4444'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.85rem', fontWeight: '900',
        color: passed ? '#10b981' : '#ef4444'
      }}>
        {score}
      </div>
    </div>
  );
}

export default function AssessmentResultsView({ addToast }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [sortField, setSortField] = useState('overallScore');
  const [sortDir, setSortDir] = useState('desc');

  const fetchResults = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiCall('/api/recruiter/candidate-results');
      setResults(data);
    } catch (err) {
      setError(err.message || 'Failed to load results');
      addToast('Failed to load candidate results', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchResults(); }, []);

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  const filtered = results
    .filter(r => {
      const q = search.toLowerCase();
      const matchSearch = r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || (r.assessmentTitle || '').toLowerCase().includes(q);
      const matchStatus =
        filterStatus === 'all' ||
        (filterStatus === 'completed' && r.overallScore !== null) ||
        (filterStatus === 'passed' && r.passed === true) ||
        (filterStatus === 'failed' && r.passed === false) ||
        (filterStatus === 'pending' && r.overallScore === null);
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      let aVal = a[sortField], bVal = b[sortField];
      if (aVal === null) aVal = sortDir === 'desc' ? -Infinity : Infinity;
      if (bVal === null) bVal = sortDir === 'desc' ? -Infinity : Infinity;
      return sortDir === 'desc' ? bVal - aVal : aVal - bVal;
    });

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronDown size={13} style={{ opacity: 0.3 }} />;
    return sortDir === 'desc' ? <ChevronDown size={13} /> : <ChevronUp size={13} />;
  };

  const thStyle = (field) => ({
    padding: '14px 16px', textAlign: 'center',
    fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase',
    color: '#64748b', letterSpacing: '0.04em', cursor: 'pointer',
    userSelect: 'none', whiteSpace: 'nowrap',
    background: sortField === field ? 'rgba(99,102,241,0.05)' : 'transparent'
  });

  const passedCount = results.filter(r => r.passed === true).length;
  const failedCount = results.filter(r => r.passed === false).length;
  const completedCount = results.filter(r => r.overallScore !== null).length;
  const avgScore = completedCount > 0
    ? Math.round(results.filter(r => r.overallScore !== null).reduce((s, r) => s + r.overallScore, 0) / completedCount)
    : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
            Assessment Results
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Live scores for all candidates who have taken the assessment.
          </p>
        </div>
        <button
          onClick={fetchResults}
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)',
            color: '#6366f1', borderRadius: '8px', padding: '8px 16px',
            fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer'
          }}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
        {[
          { label: 'Total Candidates', value: results.length, color: '#6366f1', icon: '👥' },
          { label: 'Completed', value: completedCount, color: '#3b82f6', icon: '✅' },
          { label: 'Passed', value: passedCount, color: '#10b981', icon: '🏆' },
          { label: 'Failed', value: failedCount, color: '#ef4444', icon: '❌' },
          { label: 'Avg Score', value: completedCount > 0 ? `${avgScore}%` : '—', color: '#f59e0b', icon: '📊' },
        ].map((kpi, i) => (
          <div key={i} style={{
            background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px',
            padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '8px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
          }}>
            <div style={{ fontSize: '1.4rem' }}>{kpi.icon}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: '900', color: kpi.color }}>{kpi.value}</div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600' }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{
        background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px',
        padding: '14px 16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center'
      }}>
        <div style={{ position: 'relative', flex: '1', minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search by name, email, assessment..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '9px 12px 9px 36px', borderRadius: '8px',
              border: '1px solid #e2e8f0', fontSize: '0.88rem', outline: 'none',
              color: '#1e293b', background: '#f8fafc', boxSizing: 'border-box'
            }}
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          style={{
            padding: '9px 14px', borderRadius: '8px', border: '1px solid #e2e8f0',
            background: '#f8fafc', color: '#1e293b', fontSize: '0.85rem', cursor: 'pointer'
          }}
        >
          <option value="all">All Candidates</option>
          <option value="completed">Completed</option>
          <option value="passed">Passed</option>
          <option value="failed">Failed</option>
          <option value="pending">Pending / In Progress</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px auto' }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
          Loading results...
        </div>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#ef4444', background: 'rgba(239,68,68,0.05)', borderRadius: '12px', border: '1px solid rgba(239,68,68,0.15)' }}>
          <AlertTriangle size={32} style={{ marginBottom: '12px' }} />
          <p style={{ margin: 0, fontWeight: '600' }}>{error}</p>
          <button onClick={fetchResults} style={{ marginTop: '12px', padding: '8px 18px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700' }}>
            Retry
          </button>
        </div>
      ) : (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px', color: '#94a3b8' }}>
              No candidates match your filters.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                    <th style={{ ...thStyle(null), textAlign: 'left', padding: '14px 20px' }}>Candidate</th>
                    <th style={{ ...thStyle(null), textAlign: 'left' }}>Assessment</th>
                    <th style={thStyle('mcqScore')} onClick={() => toggleSort('mcqScore')}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>MCQ <SortIcon field="mcqScore" /></div>
                    </th>
                    <th style={thStyle('codingScore')} onClick={() => toggleSort('codingScore')}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>Coding <SortIcon field="codingScore" /></div>
                    </th>
                    <th style={thStyle('commScore')} onClick={() => toggleSort('commScore')}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>Comm. <SortIcon field="commScore" /></div>
                    </th>
                    <th style={thStyle('overallScore')} onClick={() => toggleSort('overallScore')}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>Overall <SortIcon field="overallScore" /></div>
                    </th>
                    <th style={{ ...thStyle(null), textAlign: 'center' }}>Status</th>
                    <th style={{ ...thStyle(null) }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, idx) => (
                    <>
                      <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9', background: idx % 2 === 0 ? '#fff' : '#fafbfc', transition: 'background 0.15s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f0f4ff'}
                        onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? '#fff' : '#fafbfc'}
                      >
                        {/* Candidate Info */}
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0,
                              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: '#fff', fontSize: '0.85rem', fontWeight: '800'
                            }}>
                              {r.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '0.9rem' }}>{r.name}</div>
                              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{r.email}</div>
                            </div>
                          </div>
                        </td>

                        {/* Assessment Title */}
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: '600', maxWidth: '180px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {r.assessmentTitle}
                          </div>
                        </td>

                        {/* Scores */}
                        <td style={{ padding: '14px 8px' }}>
                          <ScorePill score={r.mcqScore} color="#8b5cf6" />
                        </td>
                        <td style={{ padding: '14px 8px' }}>
                          <ScorePill score={r.codingScore} color="#f59e0b" />
                        </td>
                        <td style={{ padding: '14px 8px' }}>
                          <ScorePill score={r.commScore} color="#3b82f6" />
                        </td>
                        <td style={{ padding: '14px 8px' }}>
                          <OverallScore score={r.overallScore} threshold={r.passThreshold} />
                        </td>

                        {/* Status */}
                        <td style={{ padding: '14px 8px', textAlign: 'center' }}>
                          <StatusBadge status={r.status} passed={r.passed} />
                          {r.warningsCount > 0 && (
                            <div style={{ fontSize: '0.65rem', color: '#f59e0b', marginTop: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                              <AlertTriangle size={10} /> {r.warningsCount} warning{r.warningsCount > 1 ? 's' : ''}
                            </div>
                          )}
                        </td>

                        {/* Expand */}
                        <td style={{ padding: '14px 8px', textAlign: 'center' }}>
                          <button
                            onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                            style={{
                              background: expandedId === r.id ? 'rgba(99,102,241,0.1)' : 'rgba(0,0,0,0.03)',
                              border: '1px solid #e2e8f0', borderRadius: '8px',
                              padding: '6px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                              fontSize: '0.75rem', fontWeight: '700', color: expandedId === r.id ? '#6366f1' : '#64748b'
                            }}
                          >
                            <Eye size={13} /> {expandedId === r.id ? 'Hide' : 'View'}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Detail Row */}
                      {expandedId === r.id && (
                        <tr key={`${r.id}-detail`}>
                          <td colSpan="8" style={{ background: '#f8faff', borderBottom: '2px solid #e0e7ff', padding: '0' }}>
                            <div style={{ padding: '20px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                              {/* MCQ Detail */}
                              <div style={{ background: '#fff', borderRadius: '10px', padding: '16px', border: '1px solid #ede9fe' }}>
                                <div style={{ fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase', color: '#7c3aed', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <BarChart2 size={12} /> MCQ Round
                                </div>
                                <div style={{ fontSize: '1.5rem', fontWeight: '900', color: r.mcqScore !== null ? '#8b5cf6' : '#94a3b8' }}>
                                  {r.mcqScore !== null ? `${r.mcqScore}%` : 'Not taken'}
                                </div>
                                {r.mcqTotal > 0 && (
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>
                                    {r.mcqCorrect}/{r.mcqTotal} correct answers
                                  </div>
                                )}
                                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>25 min · 30 questions</div>
                              </div>

                              {/* Coding Detail */}
                              <div style={{ background: '#fff', borderRadius: '10px', padding: '16px', border: '1px solid #fef3c7' }}>
                                <div style={{ fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase', color: '#d97706', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <BarChart2 size={12} /> Coding Round
                                </div>
                                <div style={{ fontSize: '1.5rem', fontWeight: '900', color: r.codingScore !== null ? '#f59e0b' : '#94a3b8' }}>
                                  {r.codingScore !== null ? `${r.codingScore}%` : 'Not taken'}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '6px' }}>45 min · 2 problems</div>
                              </div>

                              {/* Communication Detail */}
                              <div style={{ background: '#fff', borderRadius: '10px', padding: '16px', border: '1px solid #dbeafe' }}>
                                <div style={{ fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase', color: '#1d4ed8', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <BarChart2 size={12} /> Communication
                                </div>
                                <div style={{ fontSize: '1.5rem', fontWeight: '900', color: r.commScore !== null ? '#3b82f6' : '#94a3b8' }}>
                                  {r.commScore !== null ? `${r.commScore}%` : 'Not taken'}
                                </div>
                                {r.fluencyScore !== null && (
                                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                                    Fluency: {r.fluencyScore}% · Grammar: {r.grammarScore}%
                                  </div>
                                )}
                                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>20 min · 15 questions</div>
                              </div>

                              {/* Overall & Meta */}
                              <div style={{ background: '#fff', borderRadius: '10px', padding: '16px', border: `1px solid ${r.passed === true ? '#d1fae5' : r.passed === false ? '#fee2e2' : '#f1f5f9'}` }}>
                                <div style={{ fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase', color: r.passed === true ? '#059669' : r.passed === false ? '#dc2626' : '#64748b', marginBottom: '10px' }}>
                                  {r.passed === true ? '✅ Overall: PASSED' : r.passed === false ? '❌ Overall: FAILED' : '⏳ Overall'}
                                </div>
                                <div style={{ fontSize: '1.8rem', fontWeight: '900', color: r.passed === true ? '#10b981' : r.passed === false ? '#ef4444' : '#94a3b8' }}>
                                  {r.overallScore !== null ? `${r.overallScore}%` : '—'}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
                                  Pass threshold: {r.passThreshold}%
                                </div>
                                {r.startedAt && (
                                  <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
                                    Started: {new Date(r.startedAt).toLocaleString()}
                                  </div>
                                )}
                                {r.completedAt && (
                                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                                    Completed: {new Date(r.completedAt).toLocaleString()}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
