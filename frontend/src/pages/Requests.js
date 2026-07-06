import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function Requests() {
  const { user } = useAuth();
  const [myRequests, setMyRequests] = useState([]);
  const [eventRequests, setEventRequests] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [activeTab, setActiveTab] = useState('sent');
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/requests/my'),
      api.get('/events'),
    ]).then(([reqRes, eventsRes]) => {
      setMyRequests(reqRes.data);
      const created = eventsRes.data.filter(e => e.created_by === user.id);
      setMyEvents(created);
      if (created.length) setSelectedEvent(created[0].id);
    }).finally(() => setLoading(false));
  }, [user.id]);

  useEffect(() => {
    if (selectedEvent) {
      api.get(`/requests/event/${selectedEvent}`).then(r => setEventRequests(r.data));
    }
  }, [selectedEvent]);

  const handleAction = async (requestId, status) => {
    await api.put(`/requests/${requestId}`, { status });
    setEventRequests(prev => prev.map(r => r.id === requestId ? { ...r, status } : r));
  };

  const statusBadge = (status) => {
    const map = { pending: 'warning', accepted: 'success', rejected: 'danger' };
    return <span className={`badge badge-${map[status]}`}>{status}</span>;
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Requests</h1>
      </div>

      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: 4, width: 'fit-content' }}>
        {['sent', 'received'].map(tab => (
          <button key={tab} className={`filter-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}>
            {tab === 'sent' ? `Sent (${myRequests.length})` : `Received (${eventRequests.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'sent' && (
        myRequests.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📬</div>
            <h3>No requests sent</h3>
            <p>Browse events and send join requests</p>
            <Link to="/events" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Events</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {myRequests.map(r => (
              <div key={r.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <Link to={`/events/${r.event_id}`} style={{ fontWeight: 600, fontSize: 15, color: 'var(--text)' }}>
                    {r.event_title}
                  </Link>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                    {r.category} · Applied as {r.role_applied || 'member'}
                  </div>
                  {r.message && <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4, fontStyle: 'italic' }}>"{r.message}"</div>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  {statusBadge(r.status)}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {activeTab === 'received' && (
        myEvents.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📋</div>
            <h3>No events created</h3>
            <p>Create an event to receive join requests</p>
          </div>
        ) : (
          <div>
            <div className="form-group" style={{ maxWidth: 300, marginBottom: 20 }}>
              <label>Select Event</label>
              <select className="form-control" value={selectedEvent}
                onChange={e => setSelectedEvent(e.target.value)}>
                {myEvents.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>
            </div>
            {eventRequests.length === 0 ? (
              <div className="empty-state">
                <div className="icon">📭</div>
                <h3>No requests yet</h3>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {eventRequests.map(r => (
                  <div key={r.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div className="avatar">{r.name?.[0]?.toUpperCase()}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{r.name}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                        {r.email} · {r.experience_level} · Applying as {r.role_applied || 'member'}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                        {(r.skills || []).slice(0, 5).map(s => <span key={s} className="skill-tag">{s}</span>)}
                      </div>
                      {r.message && <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6, fontStyle: 'italic' }}>"{r.message}"</div>}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                      {r.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="btn btn-success btn-sm" onClick={() => handleAction(r.id, 'accepted')}>Accept</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleAction(r.id, 'rejected')}>Reject</button>
                        </div>
                      ) : statusBadge(r.status)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
