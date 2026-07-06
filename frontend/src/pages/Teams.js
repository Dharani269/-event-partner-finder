import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

export default function Teams() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/teams/my').then(r => setTeams(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Teams</h1>
      </div>
      {teams.length === 0 ? (
        <div className="empty-state">
          <div className="icon">👥</div>
          <h3>No teams yet</h3>
          <p>Join an event to become part of a team</p>
          <Link to="/events" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Events</Link>
        </div>
      ) : (
        <div className="grid-3">
          {teams.map(team => (
            <Link to={`/teams/${team.id}`} key={team.id} className="card team-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <span className="badge badge-primary">{team.category}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {team.member_count} members
                </span>
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{team.event_title}</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                {team.deadline
                  ? `Deadline: ${new Date(team.deadline).toLocaleDateString()}`
                  : 'No deadline'}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(team.required_skills || []).slice(0, 3).map(s => (
                  <span key={s} className="skill-tag">{s}</span>
                ))}
              </div>
              <div className="btn btn-secondary btn-sm" style={{ marginTop: 16, justifyContent: 'center' }}>
                💬 Open Chat
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
