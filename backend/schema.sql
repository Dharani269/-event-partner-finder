-- Event Partner Finder - PostgreSQL Schema
-- NOTE: First create the database manually in pgAdmin, then run this file

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  skills TEXT[] DEFAULT '{}',
  interests TEXT[] DEFAULT '{}',
  experience_level VARCHAR(20) DEFAULT 'beginner' CHECK (experience_level IN ('beginner', 'intermediate', 'advanced')),
  availability VARCHAR(50) DEFAULT 'weekends',
  bio TEXT,
  portfolio_url VARCHAR(255),
  github_url VARCHAR(255),
  avatar_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  required_skills TEXT[] DEFAULT '{}',
  team_size INTEGER DEFAULT 4,
  deadline TIMESTAMP,
  category VARCHAR(50) DEFAULT 'hackathon' CHECK (category IN ('hackathon', 'competition', 'project', 'workshop')),
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'closed', 'completed')),
  created_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  message TEXT,
  role_applied VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, event_id)
);

CREATE TABLE teams (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE UNIQUE,
  name VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE team_members (
  id SERIAL PRIMARY KEY,
  team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(50) DEFAULT 'member',
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(team_id, user_id)
);

CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  reference_id INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_events_created_by ON events(created_by);
CREATE INDEX idx_requests_user_id ON requests(user_id);
CREATE INDEX idx_requests_event_id ON requests(event_id);
CREATE INDEX idx_team_members_team_id ON team_members(team_id);
CREATE INDEX idx_team_members_user_id ON team_members(user_id);
CREATE INDEX idx_messages_team_id ON messages(team_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);

-- Sample Data
INSERT INTO users (name, email, password, skills, interests, experience_level, availability, bio) VALUES
('Alice Johnson', 'alice@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', ARRAY['React', 'JavaScript', 'CSS'], ARRAY['Web Dev', 'UI/UX'], 'intermediate', 'weekends', 'Frontend developer passionate about UI/UX'),
('Bob Smith', 'bob@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', ARRAY['Node.js', 'PostgreSQL', 'Python'], ARRAY['Backend', 'APIs'], 'advanced', 'evenings', 'Backend engineer with 3 years experience'),
('Carol White', 'carol@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', ARRAY['Figma', 'CSS', 'React'], ARRAY['Design', 'Frontend'], 'intermediate', 'flexible', 'UI/UX designer who codes'),
('David Lee', 'david@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', ARRAY['Java', 'Spring Boot', 'MySQL'], ARRAY['Backend', 'Microservices'], 'advanced', 'weekdays', 'Java developer specializing in microservices'),
('Emma Davis', 'emma@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', ARRAY['Python', 'ML', 'TensorFlow'], ARRAY['AI/ML', 'Data Science'], 'advanced', 'weekends', 'ML engineer building intelligent systems');

-- Note: All sample passwords are 'password' (hashed above)

INSERT INTO events (title, description, required_skills, team_size, deadline, category, created_by) VALUES
('Smart Campus Hackathon', 'Build innovative solutions for campus life using IoT and mobile tech', ARRAY['React', 'Node.js', 'IoT', 'Mobile'], 4, NOW() + INTERVAL '30 days', 'hackathon', 1),
('AI for Good Competition', 'Create AI-powered solutions addressing social challenges', ARRAY['Python', 'ML', 'TensorFlow', 'Data Analysis'], 3, NOW() + INTERVAL '45 days', 'competition', 2),
('Open Source Web Project', 'Collaborative open source project for student portfolio building', ARRAY['React', 'Node.js', 'PostgreSQL', 'Git'], 5, NOW() + INTERVAL '60 days', 'project', 3);

INSERT INTO teams (event_id, name) VALUES (1, 'Team Alpha'), (2, 'Team Beta');

INSERT INTO team_members (team_id, user_id, role) VALUES
(1, 1, 'frontend'), (1, 2, 'backend'),
(2, 2, 'lead'), (2, 5, 'ml-engineer');
