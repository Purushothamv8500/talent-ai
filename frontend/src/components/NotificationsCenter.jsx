import React, { useState, useEffect } from 'react';
import { Mail, Bell, ExternalLink, RefreshCw, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { apiCall } from '../utils/api';

export default function NotificationsCenter({ addToast }) {
  const [notifications, setNotifications] = useState([]);
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [notifsData, emailsData] = await Promise.all([
        apiCall('/api/notifications'),
        apiCall('/api/emails/logs')
      ]);
      
      // Sort emails and notifications by newest first
      setNotifications(notifsData.sort((a, b) => new Date(b.created_at || b.id) - new Date(a.created_at || a.id)));
      setEmails(emailsData.sort((a, b) => new Date(b.created_at || b.id) - new Date(a.created_at || a.id)));
    } catch (err) {
      console.error(err);
      if (addToast) addToast('Failed to fetch logs', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleMarkAsRead = async (id) => {
    try {
      await apiCall(`/api/notifications/${id}/read`, { method: 'PUT' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: 1 } : n));
      if (addToast) addToast('Marked as read', 'success');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center" style={{ color: 'var(--text-secondary)' }}>
        <Clock className="animate-spin mb-4" size={32} style={{ display: 'inline-block' }} />
        <p>Loading notification center...</p>
      </div>
    );
  }

  return (
    <div className="notifications-center p-6 space-y-8">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>Communication Console</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Track in-app notifications and email dispatch logs.</p>
        </div>
        <button 
          className="btn btn-outline" 
          onClick={handleRefresh} 
          disabled={refreshing}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <RefreshCw className={refreshing ? 'animate-spin' : ''} size={16} />
          {refreshing ? 'Refreshing...' : 'Refresh Logs'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '32px' }}>
        
        {/* IN-APP NOTIFICATIONS PANEL */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Bell size={20} style={{ color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', margin: 0 }}>Recruiter Inbox</h3>
          </div>

          <div className="space-y-4" style={{ maxHeight: '65vh', overflowY: 'auto', paddingRight: '8px' }}>
            {notifications.length === 0 ? (
              <div className="glass-card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No notifications received yet.
              </div>
            ) : (
              notifications.map(n => (
                <div key={n.id} className="glass-card" style={{ padding: '16px', position: 'relative', opacity: n.read ? 0.75 : 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                      {n.type.replace('_', ' ').toUpperCase()}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(n.created_at || n.id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>{n.title}</h4>
                  <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{n.message}</p>
                  
                  {!n.read && (
                    <button 
                      onClick={() => handleMarkAsRead(n.id)} 
                      style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer', padding: 0 }}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* SENT EMAILS DISPATCH LOG */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Mail size={20} style={{ color: '#10b981' }} />
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', margin: 0 }}>Outgoing Email Logs</h3>
          </div>

          <div className="space-y-4" style={{ maxHeight: '65vh', overflowY: 'auto', paddingRight: '8px' }}>
            {emails.length === 0 ? (
              <div className="glass-card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No emails dispatched yet.
              </div>
            ) : (
              emails.map(e => (
                <div key={e.id} className="glass-card" style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                      To: <strong style={{ color: 'var(--text-primary)' }}>{e.recipient_email}</strong>
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(e.created_at || e.id).toLocaleDateString()} {new Date(e.created_at || e.id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                    {e.subject}
                  </h4>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {e.status === 'sent' ? (
                        <CheckCircle size={14} style={{ color: '#10b981' }} />
                      ) : e.status === 'pending' ? (
                        <Clock size={14} style={{ color: '#eab308' }} />
                      ) : (
                        <AlertCircle size={14} style={{ color: '#ef4444' }} />
                      )}
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: e.status === 'sent' ? '#10b981' : e.status === 'pending' ? '#eab308' : '#ef4444' }}>
                        {e.status}
                      </span>
                    </div>

                    {e.preview_url ? (
                      <a 
                        href={e.preview_url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="btn btn-outline"
                        style={{ padding: '4px 10px', fontSize: '0.75rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', borderColor: '#38bdf8', color: '#38bdf8', background: 'transparent' }}
                      >
                        Open Preview <ExternalLink size={12} />
                      </a>
                    ) : (
                      e.status === 'sent' && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          Delivered via API
                        </span>
                      )
                    )}
                  </div>

                  {e.error_message && (
                    <div style={{ marginTop: '8px', padding: '8px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '4px', fontSize: '0.75rem', color: '#ef4444' }}>
                      Error: {e.error_message}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
