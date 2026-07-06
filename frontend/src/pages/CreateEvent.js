import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const SKILLS_OPTIONS = ['React', 'Node.js', 'Python', 'Java', 'JavaScript', 'CSS', 'PostgreSQL', 'MongoDB', 'ML', 'TensorFlow', 'Figma', 'Spring Boot', 'Docker', 'AWS', 'Git', 'Flutter', 'Swift', 'Kotlin'];

export default function CreateEvent() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', description: '', required_skills: [],
    team_size: 4, deadline: '', category: 'hackathon'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleSkill = (skill) => {
    setForm(prev => ({
      ...prev,
      required_skills: prev.required_skills.includes(skill)
        ? prev.required_skills.filter(s => s !== skill)
        : [...prev.required_skills, skill]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/events', form);
      navigate(`/events/${data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div className="page-header">
        <h1 className="page-title">Create Event</h1>
      </div>
      <div className="card">
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Event Title *</label>
            <input className="form-control" placeholder="e.g. Smart Campus Hackathon"
              value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea className="form-control" rows={4} placeholder="Describe your event, goals, and what you're building..."
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label>Category</label>
              <select className="form-control" value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}>
                <option value="hackathon">Hackathon</option>
                <option value="competition">Competition</option>
                <option value="project">Project</option>
                <option value="workshop">Workshop</option>
              </select>
            </div>
            <div className="form-group">
              <label>Team Size</label>
              <input className="form-control" type="number" min={2} max={10}
                value={form.team_size} onChange={e => setForm({ ...form, team_size: parseInt(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Deadline</label>
              <input className="form-control" type="datetime-local"
                value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Required Skills</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {SKILLS_OPTIONS.map(skill => (
                <button type="button" key={skill}
                  className={`skill-btn ${form.required_skills.includes(skill) ? 'selected' : ''}`}
                  onClick={() => toggleSkill(skill)}>
                  {skill}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/events')}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
