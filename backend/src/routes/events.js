const router = require('express').Router();
const pool = require('../db');
const { authenticate } = require('../middleware/auth');
const { calculateMatchScore, predictTeamSuccess, rankCandidates } = require('../utils/matching');

// GET /api/events
router.get('/', authenticate, async (req, res) => {
  const { category, status, skills } = req.query;
  try {
    let query = `SELECT e.*, u.name as creator_name,
      (SELECT COUNT(*) FROM requests r WHERE r.event_id=e.id AND r.status='accepted') as member_count
      FROM events e JOIN users u ON e.created_by=u.id WHERE 1=1`;
    const params = [];

    if (category) { params.push(category); query += ` AND e.category=$${params.length}`; }
    if (status) { params.push(status); query += ` AND e.status=$${params.length}`; }
    if (skills) { params.push(`{${skills}}`); query += ` AND e.required_skills && $${params.length}::text[]`; }

    const { rows } = await pool.query(query + ' ORDER BY e.created_at DESC', params);

    // Add match score for current user
    const userRes = await pool.query('SELECT skills,experience_level FROM users WHERE id=$1', [req.user.id]);
    const { skills: userSkills, experience_level } = userRes.rows[0] || {};

    const eventsWithScore = rows.map(e => ({
      ...e,
      matchScore: calculateMatchScore(userSkills, e.required_skills, experience_level)
    }));

    res.json(eventsWithScore);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/events/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT e.*, u.name as creator_name FROM events e JOIN users u ON e.created_by=u.id WHERE e.id=$1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Event not found' });

    // Get team members if team exists
    const teamRes = await pool.query(
      `SELECT tm.role, u.id, u.name, u.skills, u.experience_level, u.avatar_url
       FROM teams t JOIN team_members tm ON t.id=tm.team_id JOIN users u ON tm.user_id=u.id
       WHERE t.event_id=$1`, [req.params.id]
    );

    const userRes = await pool.query('SELECT skills,experience_level FROM users WHERE id=$1', [req.user.id]);
    const { skills: userSkills, experience_level } = userRes.rows[0] || {};

    const event = rows[0];
    const teamSuccess = predictTeamSuccess(teamRes.rows, event.required_skills);

    res.json({
      ...event,
      team: teamRes.rows,
      matchScore: calculateMatchScore(userSkills, event.required_skills, experience_level),
      teamSuccess
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/events
router.post('/', authenticate, async (req, res) => {
  const { title, description, required_skills = [], team_size = 4, deadline, category = 'hackathon' } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const { rows } = await pool.query(
      'INSERT INTO events (title,description,required_skills,team_size,deadline,category,created_by) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [title, description, required_skills, team_size, deadline, category, req.user.id]
    );
    // Auto-create team and add creator as lead
    const teamRes = await pool.query(
      'INSERT INTO teams (event_id, name) VALUES($1,$2) RETURNING id',
      [rows[0].id, `Team for ${title}`]
    );
    await pool.query(
      'INSERT INTO team_members (team_id, user_id, role) VALUES($1,$2,$3)',
      [teamRes.rows[0].id, req.user.id, 'lead']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/events/:id
router.put('/:id', authenticate, async (req, res) => {
  const { title, description, required_skills, team_size, deadline, category, status } = req.body;
  try {
    const check = await pool.query('SELECT created_by FROM events WHERE id=$1', [req.params.id]);
    if (!check.rows.length) return res.status(404).json({ error: 'Event not found' });
    if (check.rows[0].created_by !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Not authorized' });

    const { rows } = await pool.query(
      `UPDATE events SET title=COALESCE($1,title), description=COALESCE($2,description),
       required_skills=COALESCE($3,required_skills), team_size=COALESCE($4,team_size),
       deadline=COALESCE($5,deadline), category=COALESCE($6,category), status=COALESCE($7,status), updated_at=NOW()
       WHERE id=$8 RETURNING *`,
      [title, description, required_skills, team_size, deadline, category, status, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/events/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const check = await pool.query('SELECT created_by FROM events WHERE id=$1', [req.params.id]);
    if (!check.rows.length) return res.status(404).json({ error: 'Event not found' });
    if (check.rows[0].created_by !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Not authorized' });

    await pool.query('DELETE FROM events WHERE id=$1', [req.params.id]);
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/events/:id/suggestions - get ranked teammate suggestions
router.get('/:id/suggestions', authenticate, async (req, res) => {
  try {
    const eventRes = await pool.query('SELECT required_skills FROM events WHERE id=$1', [req.params.id]);
    if (!eventRes.rows.length) return res.status(404).json({ error: 'Event not found' });

    const { required_skills } = eventRes.rows[0];

    // Get users not already in the team
    const { rows } = await pool.query(
      `SELECT u.id, u.name, u.skills, u.experience_level, u.availability, u.avatar_url
       FROM users u WHERE u.id NOT IN (
         SELECT tm.user_id FROM teams t JOIN team_members tm ON t.id=tm.team_id WHERE t.event_id=$1
       ) AND u.id != $2`,
      [req.params.id, req.user.id]
    );

    const ranked = rankCandidates(rows, required_skills);
    res.json(ranked);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
