import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './EventDetail.css';

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestForm, setRequestForm] = useState({ message: '', role_applied: 'member' });
  const [requestStatus, setRequestStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get(`/events/${id}`),
      api.get(`/events/${id}/suggestions`),
      api.get('/requests/my'),
    ]).then(([eventRes, suggestRes, reqRes]) => {
      setEvent(eventRes.data);
      setSuggestions(suggestRes.data.slice(0, 4));
      const existing = reqRes.data.find(r => r.event_id === parseInt(id));
      if (existing) setRequestStatus(existing.status);
    }).finally(() => setLoading(false));
  }, [id]);

  const handleJoinRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/requests', { event_id: parseInt(id), ...requestForm });
      setRequestStatus('pending');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this event?')) return;
    await api.delete(`/events/${id}`);
    navigate('/events');
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!event) return <div className="empty-state"><h3>Event not found</h3></div>;

  const isCreator = event.created_by === user.id;
  const isTeamMember = event.team?.some(m => m.id === user.id);
  const daysLeft = event.deadline
    ? Math.max(0, Math.ceil((new Date(event.deadline) - new Date()) / 86400000))
    : null;

  return (
    <div className="event-detail">
      <div className="event-detail-header">
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <span className="badge badge-primary">{event.category}</span>
            <span className={`badge badge-${event.status === 'open' ? 'success' : 'secondary'}`}>{event.status}</span>
          </div>
          <h1 className="page-title">{event.title}</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
            by {event.creator_name} · {daysLeft !== null ? `${daysLeft} days left` : 'No deadline'}
          </p>
        </div>
        {isCreator && (
          <div style={{ display: 'flex', gap: 8 }}>
            <Link to={`/events/${id}/edit`} className="btn btn-secondary btn-sm">Edit</Link>
            <button className="btn btn-danger btn-sm" onClick={handleDelete}>Delete</button>
          </div>
        )}
      </div>

      <div className="event-detail-grid">
        <div className="event-detail-main">
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 className="section-title">About</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>{event.description || 'No description provided.'}</p>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <h3 className="section-title">Required Skills</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(event.required_skills || []).map(s => <span key={s} className="skill-tag">{s}</span>)}
            </div>
          </div>

          {event.team?.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 className="section-title" style={{ margin: 0 }}>Current Team</h3>
                {event.teamSuccess && (
                  <div className="success-badge">
                    🏆 {event.teamSuccess.label} · {event.teamSuccess.score}%
                  </div>
                )}
              </div>
              <div className="team-members-grid">
                {event.team.map(m => (
                  <div key={m.id} className="team-member-card">
                    <div className="avatar">{m.name?.[0]?.toUpperCase()}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{m.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {suggestions.length > 0 && isCreator && (
            <div className="card">
              <h3 className="section-title">Suggested Teammates</h3>
              <div className="suggestions-list">
                {suggestions.map(s => (
                  <div key={s.id} className="suggestion-item">
                    <div className="avatar avatar-sm">{s.name?.[0]?.toUpperCase()}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.experience_level} · {s.availability}</div>
                    </div>
                    <div className="match-pill-sm" style={{
                      background: `hsl(${s.matchScore * 1.2}, 70%, 20%)`,
                      color: `hsl(${s.matchScore * 1.2}, 70%, 60%)`
                    }}>
                      {s.matchScore}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="event-detail-sidebar">
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 className="section-title">Match Score</h3>
            <div className="match-score-display">
              <div className="match-circle" style={{
                background: `conic-gradient(var(--primary) ${event.matchScore * 3.6}deg, var(--border) 0deg)`
              }}>
                <div className="match-circle-inner">{event.matchScore}%</div>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', marginTop: 12 }}>
                Skill compatibility with this event
              </p>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <h3 className="section-title">Event Info</h3>
            <div className="info-list">
              <div className="info-row"><span>Team Size</span><strong>{event.team_size}</strong></div>
              <div className="info-row"><span>Category</span><strong>{event.category}</strong></div>
              <div className="info-row"><span>Status</span><strong>{event.status}</strong></div>
              {daysLeft !== null && <div className="info-row"><span>Deadline</span><strong>{daysLeft}d left</strong></div>}
              <div className="info-row"><span>Members</span><strong>{event.team?.length || 0}/{event.team_size}</strong></div>
            </div>
          </div>

          {!isCreator && !isTeamMember && event.status === 'open' && (
            <div className="card">
              <h3 className="section-title">Join This Event</h3>
              {requestStatus === 'pending' && (
                <div className="badge badge-warning" style={{ display: 'block', textAlign: 'center', padding: '10px' }}>
                  ⏳ Request Pending
                </div>
              )}
              {requestStatus === 'accepted' && (
                <div className="badge badge-success" style={{ display: 'block', textAlign: 'center', padding: '10px' }}>
                  ✅ You're in the team!
                </div>
              )}
              {requestStatus === 'rejected' && (
                <div className="badge badge-danger" style={{ display: 'block', textAlign: 'center', padding: '10px' }}>
                  ❌ Request Rejected
                </div>
              )}
              {!requestStatus && (
                <form onSubmit={handleJoinRequest}>
                  {error && <div className="error-msg">{error}</div>}
                  <div className="form-group">
                    <label>Role</label>
                    <select className="form-control" value={requestForm.role_applied}
                      onChange={e => setRequestForm({ ...requestForm, role_applied: e.target.value })}>
                      <option value="frontend">Frontend</option>
                      <option value="backend">Backend</option>
                      <option value="fullstack">Full Stack</option>
                      <option value="designer">Designer</option>
                      <option value="ml-engineer">ML Engineer</option>
                      <option value="member">General Member</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Message (optional)</label>
                    <textarea className="form-control" placeholder="Why do you want to join?"
                      value={requestForm.message}
                      onChange={e => setRequestForm({ ...requestForm, message: e.target.value })} />
                  </div>
                  <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={submitting}>
                    {submitting ? 'Sending...' : 'Send Join Request'}
                  </button>
                </form>
              )}
            </div>
          )}

          {isTeamMember && (
            <Link to={`/teams/${event.team_id}`} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
              💬 Open Team Chat
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
