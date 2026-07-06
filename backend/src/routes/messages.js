const router = require('express').Router();
const pool = require('../db');
const { authenticate } = require('../middleware/auth');

// GET /api/messages/:teamId - get messages for a team
router.get('/:teamId', authenticate, async (req, res) => {
  try {
    // Verify user is in the team OR is the event creator
    const memberCheck = await pool.query(
      `SELECT 1 FROM team_members WHERE team_id=$1 AND user_id=$2
       UNION
       SELECT 1 FROM teams t JOIN events e ON t.event_id=e.id WHERE t.id=$1 AND e.created_by=$2`,
      [req.params.teamId, req.user.id]
    );
    if (!memberCheck.rows.length) return res.status(403).json({ error: 'Not a team member' });

    const { rows } = await pool.query(
      `SELECT m.*, u.name as sender_name, u.avatar_url as sender_avatar
       FROM messages m JOIN users u ON m.sender_id=u.id
       WHERE m.team_id=$1 ORDER BY m.created_at ASC LIMIT 100`,
      [req.params.teamId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/messages/:teamId - send a message (REST fallback)
router.post('/:teamId', authenticate, async (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });

  try {
    const memberCheck = await pool.query(
      `SELECT 1 FROM team_members WHERE team_id=$1 AND user_id=$2
       UNION
       SELECT 1 FROM teams t JOIN events e ON t.event_id=e.id WHERE t.id=$1 AND e.created_by=$2`,
      [req.params.teamId, req.user.id]
    );
    if (!memberCheck.rows.length) return res.status(403).json({ error: 'Not a team member' });

    const { rows } = await pool.query(
      'INSERT INTO messages (sender_id, team_id, content) VALUES($1,$2,$3) RETURNING *',
      [req.user.id, req.params.teamId, content]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
