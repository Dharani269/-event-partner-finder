import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useDebounce } from '../hooks/useHooks';
import { Spinner, EmptyState, SkillList, MatchBar, StatusBadge, DeadlineBadge } from '../components/common';
import './Events.css';

const CATEGORIES = ['all', 'hackathon', 'competition', 'project', 'workshop'];

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ category: 'all', status: 'open', search: '' });
  const debouncedSearch = useDebounce(filter.search, 300);

  useEffect(() => {
    const params = {};
    if (filter.category !== 'all') params.category = filter.category;
    if (filter.status) params.status = filter.status;
    api.get('/events', { params })
      .then(r => setEvents(r.data))
      .finally(() => setLoading(false));
  }, [filter.category, filter.status]);

  const filtered = events.filter(e =>
    !debouncedSearch || e.title.toLowerCase().includes(debouncedSearch.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Events</h1>
        <Link to="/events/create" className="btn btn-primary">+ Create Event</Link>
      </div>

      <div className="events-filters">
        <input className="form-control search-input" placeholder="🔍 Search events..."
          value={filter.search} onChange={e => setFilter({ ...filter, search: e.target.value })} />
        <div className="filter-tabs">
          {CATEGORIES.map(c => (
            <button key={c} className={`filter-tab ${filter.category === c ? 'active' : ''}`}
              onClick={() => setFilter({ ...filter, category: c })}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>
        <select className="form-control" style={{ width: 'auto' }}
          value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="">All Status</option>
        </select>
      </div>

      {loading ? <Spinner /> : filtered.length === 0 ? (
        <EmptyState icon="🎯" title="No events found" subtitle="Try adjusting your filters or create a new event" />
      ) : (
        <div className="grid-3">
          {filtered.map(event => <EventCard key={event.id} event={event} />)}
        </div>
      )}
    </div>
  );
}

export function EventCard({ event }) {
  return (
    <Link to={`/events/${event.id}`} className="event-card card">
      <div className="event-card-header">
        <span className="badge badge-primary">{event.category}</span>
        <StatusBadge status={event.status} />
      </div>
      <h3 className="event-title">{event.title}</h3>
      <p className="event-desc">{event.description?.slice(0, 100)}{event.description?.length > 100 ? '...' : ''}</p>
      <SkillList skills={event.required_skills} max={4} />
      <div className="event-footer">
        <div className="event-meta">
          <span>👥 {event.team_size} members</span>
          <DeadlineBadge deadline={event.deadline} />
        </div>
      </div>
      <MatchBar score={event.matchScore} />
    </Link>
  );
}
