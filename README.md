# Event Partner Finder Platform

A full-stack web application that helps students find teammates for hackathons, college events, and competitions based on skills, interests, and availability.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js 18, React Router v6, Recharts, Socket.io-client |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Auth | JWT + bcryptjs |
| Real-time | Socket.io |
| Matching | Custom JS algorithm (skill overlap + experience scoring) |

---

## Project Structure

```
Event_partner_finder/
├── backend/
│   ├── src/
│   │   ├── routes/         # auth, users, events, requests, teams, messages, notifications
│   │   ├── middleware/     # JWT authentication
│   │   ├── utils/          # matching algorithm
│   │   ├── socket/         # Socket.io chat handler
│   │   ├── db.js           # PostgreSQL pool
│   │   └── server.js       # Express app entry
│   ├── schema.sql          # DB schema + sample data
│   └── package.json
└── frontend/
    ├── public/
    └── src/
        ├── pages/          # Login, Signup, Dashboard, Events, Teams, Chat, etc.
        ├── components/     # Layout, Sidebar, Topbar
        ├── context/        # AuthContext
        └── utils/          # api.js (axios), socket.js
```

---

## Setup Instructions

### 1. PostgreSQL Database

```bash
# Create database and run schema
psql -U postgres
\i backend/schema.sql
```

Or using psql directly:
```bash
psql -U postgres -f backend/schema.sql
```

### 2. Backend

```bash
cd backend
npm install

# Create .env file
cp .env.example .env
# Edit .env with your PostgreSQL credentials

npm run dev
# Server runs on http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm start
# App runs on http://localhost:3000
```

---

## Environment Variables (backend/.env)

```
PORT=5000
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/event_partner_finder
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

---

## API Documentation

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/signup | Register new user |
| POST | /api/auth/login | Login, returns JWT |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users/me | Get current user profile |
| PUT | /api/users/me | Update profile |
| GET | /api/users | List all users (with filters) |
| GET | /api/users/:id | Get user by ID |

### Events
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/events | List events (with match scores) |
| POST | /api/events | Create event |
| GET | /api/events/:id | Get event details + team |
| PUT | /api/events/:id | Update event |
| DELETE | /api/events/:id | Delete event |
| GET | /api/events/:id/suggestions | Get ranked teammate suggestions |

### Requests
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/requests | Send join request |
| GET | /api/requests/my | Get my sent requests |
| GET | /api/requests/event/:eventId | Get requests for my event |
| PUT | /api/requests/:id | Accept/reject request |

### Teams
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/teams/my | Get my teams |
| GET | /api/teams/:id | Get team details + members |
| PUT | /api/teams/:id/member/:userId/role | Update member role |

### Messages
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/messages/:teamId | Get team messages |
| POST | /api/messages/:teamId | Send message (REST fallback) |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/notifications | Get notifications |
| PUT | /api/notifications/read-all | Mark all as read |
| PUT | /api/notifications/:id/read | Mark one as read |

---

## Socket.io Events

| Event | Direction | Payload |
|-------|-----------|---------|
| join_team | Client → Server | teamId |
| leave_team | Client → Server | teamId |
| send_message | Client → Server | { teamId, content } |
| new_message | Server → Client | message object |
| joined_team | Server → Client | { teamId } |

---

## Matching Algorithm

Located in `backend/src/utils/matching.js`:

- **Skill Score (70%)**: Jaccard-style overlap between user skills and event required skills
- **Experience Bonus (30%)**: beginner=0, intermediate=+15, advanced=+30
- **Team Success Prediction**: Combines skill coverage, average experience, and diversity

---

## Sample Login Credentials

All sample users have password: `password`

| Name | Email | Skills |
|------|-------|--------|
| Alice Johnson | alice@example.com | React, JavaScript, CSS |
| Bob Smith | bob@example.com | Node.js, PostgreSQL, Python |
| Carol White | carol@example.com | Figma, CSS, React |
| David Lee | david@example.com | Java, Spring Boot, MySQL |
| Emma Davis | emma@example.com | Python, ML, TensorFlow |

---

## Features

- JWT authentication with role-based access (user/admin)
- Skill-based matching score (0-100%) for events
- Intelligent teammate suggestions ranked by compatibility
- Real-time team chat via Socket.io
- Join request workflow (send → accept/reject → auto-add to team)
- Team success prediction based on skill coverage and experience
- Notification system for request updates
- Responsive dashboard with charts (Recharts)
- Teammate discovery with skill/availability filters
