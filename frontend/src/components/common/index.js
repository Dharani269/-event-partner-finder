/**
 * Reusable UI Components
 */

// Loading spinner
export const Spinner = () => (
  <div className="loading"><div className="spinner" /></div>
);

// Empty state
export const EmptyState = ({ icon = '📭', title, subtitle, action }) => (
  <div className="empty-state">
    <div className="icon">{icon}</div>
    <h3>{title}</h3>
    {subtitle && <p>{subtitle}</p>}
    {action && <div style={{ marginTop: 16 }}>{action}</div>}
  </div>
);

// Avatar with fallback initials
export const Avatar = ({ name, src, size = '' }) => (
  <div className={`avatar ${size}`} style={src ? { backgroundImage: `url(${src})`, backgroundSize: 'cover' } : {}}>
    {!src && name?.[0]?.toUpperCase()}
  </div>
);

// Skill tag
export const SkillTag = ({ skill }) => (
  <span className="skill-tag">{skill}</span>
);

// Skill tags list with overflow
export const SkillList = ({ skills = [], max = 4 }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
    {skills.slice(0, max).map(s => <SkillTag key={s} skill={s} />)}
    {skills.length > max && <SkillTag skill={`+${skills.length - max}`} />}
  </div>
);

// Match score bar
export const MatchBar = ({ score }) => {
  const color = score >= 70 ? 'var(--success)' : score >= 40 ? 'var(--warning)' : 'var(--text-muted)';
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Match</span>
        <span style={{ fontSize: 12, fontWeight: 600, color }}>{score}%</span>
      </div>
      <div className="match-bar">
        <div className="match-bar-fill" style={{ width: `${score}%` }} />
      </div>
    </div>
  );
};

// Status badge
export const StatusBadge = ({ status }) => {
  const map = {
    pending: 'warning', accepted: 'success', rejected: 'danger',
    open: 'success', closed: 'secondary', completed: 'primary'
  };
  return <span className={`badge badge-${map[status] || 'secondary'}`}>{status}</span>;
};

// Modal wrapper
export const Modal = ({ open, onClose, title, children, maxWidth = 480 }) => {
  if (!open) return null;
  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
      onClick={onClose}
    >
      <div
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, width: '100%', maxWidth, maxHeight: '80vh', overflow: 'auto' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', color: 'var(--text-muted)', fontSize: 20, cursor: 'pointer' }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
};

// Confirm dialog
export const ConfirmModal = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false }) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth={400}>
    <p style={{ color: 'var(--text-muted)', marginBottom: 24, lineHeight: 1.6 }}>{message}</p>
    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
      <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => { onConfirm(); onClose(); }}>
        {confirmLabel}
      </button>
    </div>
  </Modal>
);

// Skill picker
export const SkillPicker = ({ selected = [], onChange, options }) => {
  const toggle = (skill) => onChange(
    selected.includes(skill) ? selected.filter(s => s !== skill) : [...selected, skill]
  );
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map(skill => (
        <button type="button" key={skill}
          className={`skill-btn ${selected.includes(skill) ? 'selected' : ''}`}
          onClick={() => toggle(skill)}>
          {skill}
        </button>
      ))}
    </div>
  );
};

// Days left badge
export const DeadlineBadge = ({ deadline }) => {
  if (!deadline) return null;
  const days = Math.max(0, Math.ceil((new Date(deadline) - new Date()) / 86400000));
  const color = days <= 7 ? 'danger' : days <= 14 ? 'warning' : 'secondary';
  return <span className={`badge badge-${color}`}>⏰ {days}d left</span>;
};
