CREATE TABLE IF NOT EXISTS mission_attempts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mission_slug TEXT NOT NULL CHECK (
    length(mission_slug) BETWEEN 1 AND 64
    AND mission_slug NOT GLOB '*[^a-z0-9-]*'
    AND mission_slug NOT LIKE '-%'
    AND mission_slug NOT LIKE '%-'
  ),
  score INTEGER NOT NULL CHECK (typeof(score) = 'integer' AND score BETWEEN 0 AND total),
  total INTEGER NOT NULL CHECK (typeof(total) = 'integer' AND total BETWEEN 3 AND 4),
  created_at TEXT NOT NULL CHECK (
    length(created_at) = 24 AND strftime('%Y-%m-%dT%H:%M:%fZ', created_at) IS created_at
  )
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mission_attempts_by_user
ON mission_attempts (user_id, mission_slug, created_at DESC, id DESC);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS log_mission_completion
AFTER INSERT ON mission_attempts
BEGIN
  INSERT INTO audit_events (user_id, action, details, created_at)
  VALUES (
    NEW.user_id,
    'Mission completed',
    REPLACE(NEW.mission_slug, '-', ' ') || ' · ' || NEW.score || '/' || NEW.total,
    NEW.created_at
  );
END;
