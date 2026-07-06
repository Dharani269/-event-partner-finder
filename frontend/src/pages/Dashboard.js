import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import './Dashboard.css';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ events: [], teams: [], requests: [], notifications: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/events?status=open'),
      api.get('/teams/my'),
      api.get('/requests/my'),
      api.get('/notifications'),
    ]).then(([events, teams, requests, notifs]) => {
      setData({
        events: events.data.slice(0, 5),
        teams: teams.data,
        requests: requests.data,
        notifications: notifs.data.filter(n => !n.is_read).slice(0, 5),
      });
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  const stats = [
    { label: 'Open Events', value: data.events.length, icon: '🎯', color: '#6366f1' },
    { label: 'My Teams', value: data.teams.length, icon: '👥', color: '#06b6d4' },
    { label: 'Pending Requests', value: data.requests.filter(r => r.status === 'pending').length, icon: '📬', color: '#f59e0b' },
    { label: 'Notifications', value: data.notifications.length, icon: '🔔', color: '#10b981' },
  ];

  const skillData = (user?.skills || []).slice(0, 5).map((s, i) => ({
    name: s, value: 60 + i * 8, fill: ['#6366f1','#06b6d4','#10b981','#f59e0b','#ef4444'][i]
  }));

  const requestChart = [
    { name: 'Pending', count: data.requests.filter(r => r.status === 'pending').length },
    { name: 'Accepted', count: data.requests.filter(r => r.status === 'accepted').length },
    { name: 'Rejected', count: data.requests.filter(r => r.status === 'rejected').length },
  ];

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>
            Here's what's happening with your events
          </p>
        </div>
        <Link to="/events/create" className="btn btn-primary">+ Create Event</Link>
      </div>

      <div className="grid-4" style={{ marginBottom: 28 }}>
        {stats.map(s => (
          <div key={s.label} className="card stat-card">
            <div className="stat-icon" style={{ background: `${s.color}20`, color: s.color }}>{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h3 className="section-title">Request Activity</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={requestChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#6366f1" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="section-title">Skill Strength</h3>
          {skillData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <RadialBarChart innerRadius="20%" outerRadius="90%" data={skillData}>
                <RadialBar dataKey="value" cornerRadius={4} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  formatter={(v, n, p) => [p.payload.name, '']} />
              </RadialBarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 40 }}>
              <p>Add skills to your profile to see your strength chart</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h3 className="section-title">Recent Events</h3>
            <Link to="/events" className="see-all">See all →</Link>
          </div>
          {data.events.length === 0 ? (
            <div className="empty-state" style={{ padding: 30 }}>No events yet</div>
          ) : (
            data.events.map(e => (
              <Link to={`/events/${e.id}`} key={e.id} className="list-item">
                <div className="list-item-main">
                  <div className="list-item-title">{e.title}</div>
                  <div className="list-item-sub">{e.category} · {e.member_count} members</div>
                </div>
                <div className="match-pill" style={{ background: `hsl(${e.matchScore * 1.2}, 70%, 20%)`, color: `hsl(${e.matchScore * 1.2}, 70%, 60%)` }}>
                  {e.matchScore}%
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h3 className="section-title">My Teams</h3>
            <Link to="/teams" className="see-all">See all →</Link>
          </div>
          {data.teams.length === 0 ? (
            <div className="empty-state" style={{ padding: 30 }}>
              <p>Join an event to be part of a team</p>
            </div>
          ) : (
            data.teams.map(t => (
              <Link to={`/teams/${t.id}`} key={t.id} className="list-item">
                <div className="team-icon">👥</div>
                <div className="list-item-main">
                  <div className="list-item-title">{t.event_title}</div>
                  <div className="list-item-sub">{t.member_count} members · {t.category}</div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      {data.notifications.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <h3 className="section-title">Unread Notifications</h3>
          {data.notifications.map(n => (
            <div key={n.id} className="notif-row">
              <span className="notif-dot" />
              <span>{n.message}</span>
              <span className="notif-date">{new Date(n.created_at).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
