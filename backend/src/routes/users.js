const router = require('express').Router();
const pool = require('../db');
const { authenticate } = require('../middleware/auth');

// GET /api/users/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id,name,email,role,skills,interests,experience_level,availability,bio,portfolio_url,github_url,avatar_url,created_at FROM users WHERE id=$1',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/users/me
router.put('/me', authenticate, async (req, res) => {
  const { name, skills, interests, experience_level, availability, bio, portfolio_url, github_url, avatar_url } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE users SET name=COALESCE($1,name), skills=COALESCE($2,skills), interests=COALESCE($3,interests),
       experience_level=COALESCE($4,experience_level), availability=COALESCE($5,availability),
       bio=COALESCE($6,bio), portfolio_url=COALESCE($7,portfolio_url), github_url=COALESCE($8,github_url),
       avatar_url=COALESCE($9,avatar_url), updated_at=NOW()
       WHERE id=$10 RETURNING id,name,email,role,skills,interests,experience_level,availability,bio,portfolio_url,github_url,avatar_url`,
      [name, skills, interests, experience_level, availability, bio, portfolio_url, github_url, avatar_url, req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id,name,email,skills,interests,experience_level,availability,bio,portfolio_url,github_url,avatar_url FROM users WHERE id=$1',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users - list all users (for teammate discovery)
router.get('/', authenticate, async (req, res) => {
  const { skills, availability, experience_level } = req.query;
  try {
    let query = 'SELECT id,name,email,skills,interests,experience_level,availability,bio,avatar_url FROM users WHERE id!=$1';
    const params = [req.user.id];

    if (skills) {
      params.push(`{${skills}}`);
      query += ` AND skills && $${params.length}::text[]`;
    }
    if (availability) {
      params.push(availability);
      query += ` AND availability=$${params.length}`;
    }
    if (experience_level) {
      params.push(experience_level);
      query += ` AND experience_level=$${params.length}`;
    }

    const { rows } = await pool.query(query + ' ORDER BY name', params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
