import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const SKILLS_OPTIONS = ['React', 'Node.js', 'Python', 'Java', 'JavaScript', 'CSS', 'PostgreSQL', 'MongoDB', 'ML', 'TensorFlow', 'Figma', 'Spring Boot', 'Docker', 'AWS', 'Git', 'Flutter', 'Swift', 'Kotlin'];

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [teammates, setTeammates] = useState([]);
  const [showConnections, setShowConnections] = useState(false);

  useEffect(() => {
    api.get('/users/me').then(r => setForm(r.data));
    // Get all teammates from user's teams
    api.get('/teams/my').then(async teamsRes => {
      const memberSets = await Promise.all(
        teamsRes.data.map(t => api.get(`/teams/${t.id}`))
      );
      const allMembers = memberSets.flatMap(r => r.data.members || []);
      // Unique members excluding self
      const unique = allMembers.filter((m, i, arr) =>
        m.id !== user?.id && arr.findIndex(x => x.id === m.id) === i
      );
      setTeammates(unique);
    }).catch(() => {});
  }, [user]);

  const toggleSkill = (skill) => {
    setForm(prev => ({
      ...prev,
      skills: prev.skills?.includes(skill)
        ? prev.skills.filter(s => s !== skill)
        : [...(prev.skills || []), skill]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);
    try {
      const { data } = await api.put('/users/me', form);
      updateUser(data);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  if (!form) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="avatar avatar-lg">{user?.name?.[0]?.toUpperCase()}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{user?.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{user?.email}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
              <span className="badge badge-primary">{user?.role}</span>
              <span className="badge badge-secondary">{form.experience_level}</span>
            </div>
          </div>
          {/* Connections count */}
          <button
            onClick={() => setShowConnections(true)}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: 12, padding: '12px 20px', cursor: 'pointer', transition: 'all 0.2s',
              color: 'var(--text)',
            }}
          >
            <span style={{ fontSize: 28, fontWeight: 700, color: 'var(--primary)' }}>{teammates.length}</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Connections</span>
          </button>
        </div>
      </div>

      {/* Connections Modal */}
      {showConnections && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }} onClick={() => setShowConnections(false)}>
          <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 16, padding: 24, width: '90%', maxWidth: 480,
            maxHeight: '70vh', overflow: 'auto'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Connections ({teammates.length})</h3>
              <button onClick={() => setShowConnections(false)}
                style={{ background: 'none', color: 'var(--text-muted)', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            {teammates.length === 0 ? (
              <div className="empty-state" style={{ padding: 30 }}>
                <p>Join a team to make connections!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {teammates.map(m => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div className="avatar">{m.name?.[0]?.toUpperCase()}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{m.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.role} · {m.experience_level}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                        {(m.skills || []).slice(0, 3).map(s => <span key={s} className="skill-tag">{s}</span>)}
                      </div>
                    </div>
                    {m.github_url && (
                      <a href={m.github_url} target="_blank" rel="noreferrer"
                        style={{ fontSize: 12, color: 'var(--primary)' }}>GitHub →</a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="card">
        {error && <div className="error-msg">{error}</div>}
        {success && (
          <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
            ✅ Profile updated successfully
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-control" value={form.name || ''}
                onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Experience Level</label>
              <select className="form-control" value={form.experience_level || 'beginner'}
                onChange={e => setForm({ ...form, experience_level: e.target.value })}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Bio</label>
            <textarea className="form-control" rows={3} placeholder="Tell others about yourself..."
              value={form.bio || ''} onChange={e => setForm({ ...form, bio: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label>Availability</label>
              <select className="form-control" value={form.availability || 'weekends'}
                onChange={e => setForm({ ...form, availability: e.target.value })}>
                <option value="weekends">Weekends</option>
                <option value="weekdays">Weekdays</option>
                <option value="evenings">Evenings</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
            <div className="form-group">
              <label>Portfolio URL</label>
              <input className="form-control" placeholder="https://yourportfolio.com"
                value={form.portfolio_url || ''} onChange={e => setForm({ ...form, portfolio_url: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>GitHub URL</label>
            <input className="form-control" placeholder="https://github.com/username"
              value={form.github_url || ''} onChange={e => setForm({ ...form, github_url: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Skills</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {SKILLS_OPTIONS.map(skill => (
                <button type="button" key={skill}
                  className={`skill-btn ${form.skills?.includes(skill) ? 'selected' : ''}`}
                  onClick={() => toggleSkill(skill)}>
                  {skill}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
