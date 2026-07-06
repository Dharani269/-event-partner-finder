import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { connectSocket } from '../utils/socket';
import api from '../utils/api';
import './Layout.css';

export default function Layout() {
  const { user, logout, theme, toggleTheme, chatNotifs, addChatNotif } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    api.get('/notifications').then(r => setNotifications(r.data)).catch(() => {});
  }, []);

  // Global socket for chat notifications
  useEffect(() => {
    const socket = connectSocket();

    // Join all user's teams for notifications
    api.get('/teams/my').then(r => {
      r.data.forEach(t => socket.emit('join_team', t.id));
    }).catch(() => {});

    socket.on('new_message', (msg) => {
      if (msg.sender_id !== user?.id) {
        addChatNotif(msg);
        // Also add to notifications list
        setNotifications(prev => [{
          id: Date.now(),
          message: `💬 ${msg.sender_name}: ${msg.content.slice(0, 40)}`,
          is_read: false,
          created_at: new Date()
        }, ...prev]);
      }
    });

    return () => socket.off('new_message');
  }, [user, addChatNotif]);

  const unread = notifications.filter(n => !n.is_read).length;

  const handleLogout = () => { logout(); navigate('/login'); };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const navItems = [
    { to: '/dashboard', icon: '⊞', label: 'Dashboard' },
    { to: '/events', icon: '🎯', label: 'Events' },
    { to: '/discover', icon: '🔍', label: 'Discover' },
    { to: '/teams', icon: '👥', label: 'My Teams' },
    { to: '/requests', icon: '📬', label: 'Requests' },
    { to: '/profile', icon: '👤', label: 'Profile' },
    { to: '/settings', icon: '⚙️', label: 'Settings' },
  ];

  return (
    <div className="layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <span className="logo-icon">⚡</span>
          <span className="logo-text">EventPartner</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="avatar avatar-sm">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-details">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Logout">⏻</button>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
          <div className="topbar-right">
            <button className="theme-btn" onClick={toggleTheme} title="Toggle theme">
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <div className="notif-wrapper">
              <button className="notif-btn" onClick={() => setShowNotif(!showNotif)}>
                🔔
                {unread > 0 && <span className="notif-badge">{unread}</span>}
              </button>
              {showNotif && (
                <div className="notif-dropdown">
                  <div className="notif-header">
                    <span>Notifications</span>
                    {unread > 0 && <button onClick={markAllRead}>Mark all read</button>}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="notif-empty">No notifications</div>
                  ) : (
                    notifications.slice(0, 8).map((n, i) => (
                      <div key={n.id || i} className={`notif-item ${!n.is_read ? 'unread' : ''}`}>
                        <div className="notif-msg">{n.message}</div>
                        <div className="notif-time">{new Date(n.created_at).toLocaleDateString()}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>

      {/* Chat toast notifications */}
      <div className="chat-toast-container">
        {chatNotifs.map(n => (
          <div key={n.id} className="chat-toast">
            <div className="avatar avatar-sm">{n.sender_name?.[0]?.toUpperCase()}</div>
            <div className="chat-toast-content">
              <div className="chat-toast-sender">{n.sender_name}</div>
              <div className="chat-toast-msg">{n.content}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
