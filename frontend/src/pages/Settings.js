import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { theme, toggleTheme, user } = useAuth();

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Appearance</h3>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 500, marginBottom: 4 }}>Theme</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Currently using {theme} mode
            </div>
          </div>
          <button
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 20px',
              background: theme === 'dark' ? '#1e293b' : '#f1f5f9',
              border: '2px solid var(--border)',
              borderRadius: 50,
              cursor: 'pointer',
              transition: 'all 0.3s',
              color: 'var(--text)',
              fontFamily: 'inherit',
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            <span style={{ fontSize: 20 }}>{theme === 'dark' ? '🌙' : '☀️'}</span>
            {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            <div style={{
              width: 44,
              height: 24,
              background: theme === 'dark' ? 'var(--primary)' : '#cbd5e1',
              borderRadius: 12,
              position: 'relative',
              transition: 'background 0.3s',
            }}>
              <div style={{
                width: 18,
                height: 18,
                background: 'white',
                borderRadius: '50%',
                position: 'absolute',
                top: 3,
                left: theme === 'dark' ? 23 : 3,
                transition: 'left 0.3s',
              }} />
            </div>
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Notifications</h3>
        {[
          { label: 'Chat messages', sub: 'Show toast when new message arrives', enabled: true },
          { label: 'Join requests', sub: 'Notify when someone requests to join your event', enabled: true },
          { label: 'Request updates', sub: 'Notify when your request is accepted/rejected', enabled: true },
        ].map(item => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: 14 }}>{item.label}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{item.sub}</div>
            </div>
            <div style={{
              width: 44, height: 24,
              background: item.enabled ? 'var(--primary)' : 'var(--border)',
              borderRadius: 12, position: 'relative',
            }}>
              <div style={{
                width: 18, height: 18, background: 'white', borderRadius: '50%',
                position: 'absolute', top: 3, left: item.enabled ? 23 : 3, transition: 'left 0.3s',
              }} />
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Account</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
          <div className="avatar avatar-lg">{user?.name?.[0]?.toUpperCase()}</div>
          <div>
            <div style={{ fontWeight: 600 }}>{user?.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.email}</div>
            <span className="badge badge-primary" style={{ marginTop: 6 }}>{user?.role}</span>
          </div>
        </div>
        <div style={{ marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>
          To update your profile details, go to the <a href="/profile" style={{ color: 'var(--primary)' }}>Profile page</a>
        </div>
      </div>
    </div>
  );
}
