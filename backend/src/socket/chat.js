const pool = require('../db');
const jwt = require('jsonwebtoken');

const setupSocket = (io) => {
  // Auth middleware for socket
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ User ${socket.user.id} (${socket.user.email}) connected`);

    // Join a team room
    socket.on('join_team', async (teamId) => {
      try {
        // Allow team members OR event creator
        const { rows } = await pool.query(
          `SELECT 1 FROM team_members WHERE team_id=$1 AND user_id=$2
           UNION
           SELECT 1 FROM teams t JOIN events e ON t.event_id=e.id WHERE t.id=$1 AND e.created_by=$2`,
          [teamId, socket.user.id]
        );
        if (rows.length) {
          socket.join(`team_${teamId}`);
          socket.emit('joined_team', { teamId });
          console.log(`User ${socket.user.id} joined team_${teamId}`);
        } else {
          socket.emit('error', { message: 'Not authorized to join this team room' });
        }
      } catch (err) {
        console.error('join_team error:', err.message);
        socket.emit('error', { message: err.message });
      }
    });

    // Send message
    socket.on('send_message', async ({ teamId, content }) => {
      if (!content?.trim()) return;
      try {
        // Allow team members OR event creator
        const memberCheck = await pool.query(
          `SELECT 1 FROM team_members WHERE team_id=$1 AND user_id=$2
           UNION
           SELECT 1 FROM teams t JOIN events e ON t.event_id=e.id WHERE t.id=$1 AND e.created_by=$2`,
          [teamId, socket.user.id]
        );
        if (!memberCheck.rows.length) {
          return socket.emit('error', { message: 'Not authorized' });
        }

        const { rows } = await pool.query(
          'INSERT INTO messages (sender_id, team_id, content) VALUES($1,$2,$3) RETURNING *',
          [socket.user.id, teamId, content.trim()]
        );

        const userRes = await pool.query('SELECT name, avatar_url FROM users WHERE id=$1', [socket.user.id]);
        const message = {
          ...rows[0],
          sender_name: userRes.rows[0]?.name,
          sender_avatar: userRes.rows[0]?.avatar_url
        };

        io.to(`team_${teamId}`).emit('new_message', message);
      } catch (err) {
        console.error('send_message error:', err.message);
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('leave_team', (teamId) => {
      socket.leave(`team_${teamId}`);
      console.log(`User ${socket.user.id} left team_${teamId}`);
    });

    socket.on('disconnect', () => {
      console.log(`❌ User ${socket.user.id} disconnected`);
    });
  });
};

module.exports = setupSocket;
