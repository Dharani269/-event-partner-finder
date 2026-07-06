import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useDebounce } from '../hooks/useHooks';
import { Spinner, EmptyState, Avatar, SkillList } from '../components/common';

export default function Discover() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ skills: '', availability: '', experience_level: '' });
  const debouncedSkill = useDebounce(filters.skills, 400);

  const fetchUsers = () => {
    const params = {};
    if (debouncedSkill) params.skills = debouncedSkill;
    if (filters.availability) params.availability = filters.availability;
    if (filters.experience_level) params.experience_level = filters.experience_level;
    setLoading(true);
    api.get('/users', { params }).then(r => setUsers(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, [debouncedSkill, filters.availability, filters.experience_level]); // eslint-disable-line

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Discover Teammates</h1>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <input className="form-control" style={{ flex: 1, minWidth: 180 }}
          placeholder="Filter by skill (e.g. React)"
          value={filters.skills}
          onChange={e => setFilters({ ...filters, skills: e.target.value })} />
        <select className="form-control" style={{ width: 'auto' }}
          value={filters.availability}
          onChange={e => setFilters({ ...filters, availability: e.target.value })}>
          <option value="">Any Availability</option>
          <option value="weekends">Weekends</option>
          <option value="weekdays">Weekdays</option>
          <option value="evenings">Evenings</option>
          <option value="flexible">Flexible</option>
        </select>
        <select className="form-control" style={{ width: 'auto' }}
          value={filters.experience_level}
          onChange={e => setFilters({ ...filters, experience_level: e.target.value })}>
          <option value="">Any Level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {loading ? <Spinner /> : users.length === 0 ? (
        <EmptyState icon="🔍" title="No users found" subtitle="Try adjusting your filters" />
      ) : (
        <div className="grid-3">
          {users.map(u => (
            <div key={u.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar name={u.name} size="avatar-lg" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>{u.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{u.experience_level}</div>
                </div>
              </div>
              {u.bio && <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{u.bio}</p>}
              <SkillList skills={u.skills} max={5} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-muted)' }}>
                <span>⏰ {u.availability}</span>
                {u.github_url && <a href={u.github_url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>GitHub →</a>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
