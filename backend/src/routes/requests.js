const router = require('express').Router();
const pool = require('../db');
const { authenticate } = require('../middleware/auth');

const createNotification = async (userId, type, message, referenceId) => {
  await pool.query(
    'INSERT INTO notifications (user_id, type, message, reference_id) VALUES($1,$2,$3,$4)',
    [userId, type, message, referenceId]
  );
};

// POST /api/requests - send join request
router.post('/', authenticate, async (req, res) => {
  const { event_id, message, role_applied } = req.body;
  if (!event_id) return res.status(400).json({ error: 'event_id required' });

  try {
    const eventRes = await pool.query('SELECT created_by, title, team_size FROM events WHERE id=$1', [event_id]);
    if (!eventRes.rows.length) return res.status(404).json({ error: 'Event not found' });

    const event = eventRes.rows[0];
    if (event.created_by === req.user.id)
      return res.status(400).json({ error: 'Cannot request to join your own event' });

    const { rows } = await pool.query(
      'INSERT INTO requests (user_id,event_id,message,role_applied) VALUES($1,$2,$3,$4) RETURNING *',
      [req.user.id, event_id, message, role_applied]
    );

    // Notify event creator
    const userRes = await pool.query('SELECT name FROM users WHERE id=$1', [req.user.id]);
    await createNotification(
      event.created_by, 'join_request',
      `${userRes.rows[0].name} wants to join "${event.title}"`, rows[0].id
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Already requested to join this event' });
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/my - get current user's requests
router.get('/my', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.*, e.title as event_title, e.category, e.deadline
       FROM requests r JOIN events e ON r.event_id=e.id
       WHERE r.user_id=$1 ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/event/:eventId - get requests for an event (creator only)
router.get('/event/:eventId', authenticate, async (req, res) => {
  try {
    const check = await pool.query('SELECT created_by FROM events WHERE id=$1', [req.params.eventId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Event not found' });
    if (check.rows[0].created_by !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Not authorized' });

    const { rows } = await pool.query(
      `SELECT r.*, u.name, u.email, u.skills, u.experience_level, u.avatar_url
       FROM requests r JOIN users u ON r.user_id=u.id
       WHERE r.event_id=$1 ORDER BY r.created_at DESC`,
      [req.params.eventId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/requests/:id - accept or reject
router.put('/:id', authenticate, async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status))
    return res.status(400).json({ error: 'Status must be accepted or rejected' });

  try {
    const reqRes = await pool.query(
      'SELECT r.*, e.created_by, e.title, e.team_size FROM requests r JOIN events e ON r.event_id=e.id WHERE r.id=$1',
      [req.params.id]
    );
    if (!reqRes.rows.length) return res.status(404).json({ error: 'Request not found' });

    const request = reqRes.rows[0];
    if (request.created_by !== req.user.id)
      return res.status(403).json({ error: 'Not authorized' });

    const { rows } = await pool.query(
      'UPDATE requests SET status=$1 WHERE id=$2 RETURNING *',
      [status, req.params.id]
    );

    if (status === 'accepted') {
      // Add to team
      const teamRes = await pool.query('SELECT id FROM teams WHERE event_id=$1', [request.event_id]);
      if (teamRes.rows.length) {
        await pool.query(
          'INSERT INTO team_members (team_id, user_id, role) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
          [teamRes.rows[0].id, request.user_id, request.role_applied || 'member']
        );
      }
    }

    // Notify the requester
    await createNotification(
      request.user_id, `request_${status}`,
      `Your request to join "${request.title}" was ${status}`, request.event_id
    );

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
