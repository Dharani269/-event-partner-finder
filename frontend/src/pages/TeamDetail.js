import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { connectSocket } from '../utils/socket';
import './TeamDetail.css';

export default function TeamDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [socketReady, setSocketReady] = useState(false);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    // Load team data first
    api.get(`/teams/${id}`)
      .then(teamRes => {
        setTeam(teamRes.data);
        return api.get(`/messages/${id}`);
      })
      .then(msgRes => setMessages(msgRes.data))
      .catch(err => console.error('Load error:', err.response?.data || err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    // Setup socket after component mounts
    const socket = connectSocket();
    socketRef.current = socket;

    const onConnect = () => {
      console.log('Socket connected');
      socket.emit('join_team', parseInt(id));
      setSocketReady(true);
    };

    const onJoined = ({ teamId }) => {
      console.log('Joined team room:', teamId);
    };

    const onNewMessage = (msg) => {
      setMessages(prev => [...prev, msg]);
    };

    const onError = (err) => {
      console.error('Socket error:', err);
    };

    if (socket.connected) {
      onConnect();
    } else {
      socket.on('connect', onConnect);
    }

    socket.on('joined_team', onJoined);
    socket.on('new_message', onNewMessage);
    socket.on('error', onError);

    return () => {
      socket.emit('leave_team', parseInt(id));
      socket.off('connect', onConnect);
      socket.off('joined_team', onJoined);
      socket.off('new_message', onNewMessage);
      socket.off('error', onError);
    };
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socketRef.current) return;
    socketRef.current.emit('send_message', { teamId: parseInt(id), content: input });
    setInput('');
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!team) return <div className="empty-state"><h3>Team not found</h3></div>;

  return (
    <div className="team-detail">
      <div className="team-detail-left">
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{team.event_title}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>{team.category}</p>

          {team.teamSuccess && (
            <div className="success-meter">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>Team Success Prediction</span>
                <span style={{ fontSize: 13, color: 'var(--success)' }}>{team.teamSuccess.label}</span>
              </div>
              <div className="match-bar">
                <div className="match-bar-fill" style={{ width: `${team.teamSuccess.score}%` }} />
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Skill coverage: {team.teamSuccess.coverage}%
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Team Members</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {team.members?.map(m => (
              <div key={m.id} className="member-row">
                <div className="avatar avatar-sm">{m.name?.[0]?.toUpperCase()}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.role}</div>
                </div>
                <span className="badge badge-secondary">{m.experience_level}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8, color: 'var(--text-muted)' }}>Required Skills</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(team.required_skills || []).map(s => <span key={s} className="skill-tag">{s}</span>)}
            </div>
          </div>
        </div>
      </div>

      <div className="chat-panel card">
        <div className="chat-header">
          <span>💬 Team Chat</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{team.members?.length} members</span>
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: socketReady ? 'var(--success)' : 'var(--warning)',
              display: 'inline-block'
            }} title={socketReady ? 'Connected' : 'Connecting...'} />
          </div>
        </div>

        <div className="chat-messages">
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40, fontSize: 14 }}>
              No messages yet. Say hello! 👋
            </div>
          )}
          {messages.map((msg, i) => {
            const isMe = msg.sender_id === user.id;
            return (
              <div key={msg.id || i} className={`message ${isMe ? 'message-me' : 'message-other'}`}>
                {!isMe && (
                  <div className="avatar avatar-sm">{msg.sender_name?.[0]?.toUpperCase()}</div>
                )}
                <div className="message-content">
                  {!isMe && <div className="message-sender">{msg.sender_name}</div>}
                  <div className="message-bubble">{msg.content}</div>
                  <div className="message-time">
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <form className="chat-input-row" onSubmit={sendMessage}>
          <input
            className="form-control"
            placeholder={socketReady ? 'Type a message...' : 'Connecting...'}
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={!socketReady}
          />
          <button type="submit" className="btn btn-primary" disabled={!input.trim() || !socketReady}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
