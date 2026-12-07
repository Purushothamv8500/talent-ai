import { useState } from 'react';
import { Briefcase, MapPin, Clock, ExternalLink, Search, RefreshCw, AlertCircle } from 'lucide-react';

export default function BcgApplicants({ candidates, loading, error, onRefresh }) {
  const [search, setSearch] = useState('');

  const filtered = (candidates || []).filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bcg-applicants-module">
      {/* Header */}
      <div className="ac-header mb-8" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Briefcase size={24} style={{ color: 'var(--primary)' }} />
            BCG Design & Strategy Applicants
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Live job listings scraped from BCG Careers — Design &amp; Strategy vertical.
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={onRefresh}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '120px', justifyContent: 'center' }}
        >
          <RefreshCw size={16} className={loading ? 'spin-animation' : ''} />
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Search Bar */}
      <div style={{ position: 'relative', maxWidth: '420px', marginBottom: '1.5rem' }}>
        <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
        <input
          type="text"
          placeholder="Search by title or location…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '0.7rem 0.75rem 0.7rem 2.5rem',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-card)',
            fontSize: '0.95rem',
            color: 'var(--text-primary)',
            outline: 'none',
            transition: 'border-color 0.2s'
          }}
        />
      </div>

      {/* Error State */}
      {error && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid #fca5a5',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '1.5rem',
          color: '#b91c1c'
        }}>
          <AlertCircle size={20} />
          <span><strong>Error:</strong> {error}. The BCG careers page may be temporarily unavailable.</span>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', gap: '1rem' }}>
          <RefreshCw size={36} className="spin-animation" style={{ color: 'var(--primary)' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Fetching listings from BCG Careers…</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filtered.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '4rem 2rem',
          background: 'var(--bg-card)',
          borderRadius: '16px',
          border: '1px solid var(--border-color)'
        }}>
          <Briefcase size={48} style={{ color: 'var(--text-secondary)', opacity: 0.4, marginBottom: '1rem' }} />
          <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>No Listings Found</h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            {search ? 'No results match your search. Try a different keyword.' : 'No BCG listings were returned. Click Refresh to try again.'}
          </p>
        </div>
      )}

      {/* Card Grid */}
      {!loading && filtered.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
          gap: '1.25rem'
        }}>
          {filtered.map(c => (
            <div
              key={c.id}
              style={{
                background: 'var(--bg-card)',
                borderRadius: '14px',
                border: '1px solid var(--border-color)',
                padding: '1.5rem',
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'default',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}
              className="bcg-card-hover"
            >
              {/* Title */}
              <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', lineHeight: '1.35' }}>
                {c.name}
              </h3>

              {/* Meta row */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {c.location && c.location !== 'Location TBD' && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <MapPin size={14} /> {c.location}
                  </span>
                )}
                {c.experience && c.experience !== 'N/A' && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Clock size={14} /> {c.experience}
                  </span>
                )}
              </div>

              {/* Status badge */}
              <span style={{
                alignSelf: 'flex-start',
                padding: '0.3rem 0.75rem',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: '600',
                background: 'rgba(99, 102, 241, 0.1)',
                color: 'var(--primary)'
              }}>
                {c.status}
              </span>

              {/* Spacer */}
              <div style={{ flex: 1 }} />

              {/* Apply link */}
              {c.profileUrl && (
                <a
                  href={c.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    justifyContent: 'center',
                    fontSize: '0.88rem',
                    marginTop: '0.25rem',
                    textDecoration: 'none'
                  }}
                >
                  View on BCG <ExternalLink size={14} />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Inline styles for hover effect and spin animation */}
      <style>{`
        .bcg-card-hover:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(0,0,0,0.08);
        }
        .spin-animation {
          animation: bcg-spin 1s linear infinite;
        }
        @keyframes bcg-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
