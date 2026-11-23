CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'instructor')),
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position > 0),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (course_id, position)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS quiz_questions (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position > 0),
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL CHECK (json_valid(options_json) AND json_type(options_json) = 'array'),
  answer_index INTEGER NOT NULL CHECK (answer_index >= 0 AND answer_index < json_array_length(options_json)),
  explanation TEXT NOT NULL,
  UNIQUE (course_id, position)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, lesson_id)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= total),
  total INTEGER NOT NULL CHECK (total > 0),
  created_at TEXT NOT NULL
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS audit_events (
  id INTEGER PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS lesson_progress_by_lesson ON lesson_progress (lesson_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS quiz_attempts_by_user_course ON quiz_attempts (user_id, course_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS quiz_attempts_by_course_user ON quiz_attempts (course_id, user_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sessions_by_expiry ON sessions (expires_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS audit_events_by_user ON audit_events (user_id, created_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS audit_events_by_time ON audit_events (created_at DESC);
--> statement-breakpoint

CREATE TRIGGER IF NOT EXISTS log_lesson_completion
AFTER INSERT ON lesson_progress
BEGIN
  INSERT INTO audit_events (user_id, action, details, created_at)
  SELECT NEW.user_id, 'Lesson completed', title, NEW.completed_at
  FROM lessons WHERE id = NEW.lesson_id;
END;
--> statement-breakpoint

CREATE TRIGGER IF NOT EXISTS log_quiz_submission
AFTER INSERT ON quiz_attempts
BEGIN
  INSERT INTO audit_events (user_id, action, details, created_at)
  SELECT NEW.user_id, 'Quiz submitted', title || ' · ' || NEW.score || '/' || NEW.total, NEW.created_at
  FROM courses WHERE id = NEW.course_id;
END;
