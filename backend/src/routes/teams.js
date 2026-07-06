const router = require('express').Router();
const pool = require('../db');
const { authenticate } = require('../middleware/auth');
const { predictTeamSuccess } = require('../utils/matching');

// GET /api/teams/my - get teams current user belongs to
router.get('/my', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.*, e.title as event_title, e.category, e.deadline, e.required_skills,
        (SELECT COUNT(*) FROM team_members tm2 WHERE tm2.team_id=t.id) as member_count
       FROM teams t
       JOIN team_members tm ON t.id=tm.team_id
       JOIN events e ON t.event_id=e.id
       WHERE tm.user_id=$1`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/teams/:id - get team details with members
router.get('/:id', authenticate, async (req, res) => {
  try {
    const teamRes = await pool.query(
      `SELECT t.*, e.title as event_title, e.required_skills, e.category, e.deadline
       FROM teams t JOIN events e ON t.event_id=e.id WHERE t.id=$1`,
      [req.params.id]
    );
    if (!teamRes.rows.length) return res.status(404).json({ error: 'Team not found' });

    const membersRes = await pool.query(
      `SELECT tm.role, tm.joined_at, u.id, u.name, u.email, u.skills, u.experience_level, u.avatar_url, u.github_url
       FROM team_members tm JOIN users u ON tm.user_id=u.id WHERE tm.team_id=$1`,
      [req.params.id]
    );

    const team = teamRes.rows[0];
    const success = predictTeamSuccess(membersRes.rows, team.required_skills);

    res.json({ ...team, members: membersRes.rows, teamSuccess: success });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/teams/:id/member/:userId/role - update member role
router.put('/:id/member/:userId/role', authenticate, async (req, res) => {
  const { role } = req.body;
  try {
    // Only team event creator can update roles
    const check = await pool.query(
      'SELECT e.created_by FROM teams t JOIN events e ON t.event_id=e.id WHERE t.id=$1',
      [req.params.id]
    );
    if (!check.rows.length) return res.status(404).json({ error: 'Team not found' });
    if (check.rows[0].created_by !== req.user.id)
      return res.status(403).json({ error: 'Not authorized' });

    await pool.query(
      'UPDATE team_members SET role=$1 WHERE team_id=$2 AND user_id=$3',
      [role, req.params.id, req.params.userId]
    );
    res.json({ message: 'Role updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
