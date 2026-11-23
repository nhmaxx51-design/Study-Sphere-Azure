CREATE TABLE IF NOT EXISTS content_releases (
  name TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS assessment_attempts (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assessment_id TEXT NOT NULL REFERENCES courses(slug) ON DELETE RESTRICT,
  status TEXT NOT NULL CHECK (status IN ('active', 'submitted', 'expired')),
  started_at TEXT NOT NULL,
  expires_at TEXT NOT NULL CHECK (expires_at > started_at),
  submitted_at TEXT,
  answers_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(answers_json) AND json_type(answers_json) = 'array'),
  result_json TEXT CHECK (result_json IS NULL OR (json_valid(result_json) AND json_type(result_json) = 'object')),
  score INTEGER,
  total INTEGER NOT NULL CHECK (total > 0),
  CHECK (
    (status = 'submitted' AND submitted_at IS NOT NULL AND submitted_at >= started_at
      AND submitted_at < expires_at AND score IS NOT NULL AND score >= 0 AND score <= total
      AND result_json IS NOT NULL AND json_extract(result_json, '$.score') IS score
      AND json_extract(result_json, '$.total') IS total)
    OR (status IN ('active', 'expired') AND submitted_at IS NULL AND score IS NULL AND result_json IS NULL)
  )
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS one_active_assessment
ON assessment_attempts (user_id, assessment_id) WHERE status = 'active';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS assessment_attempts_by_user
ON assessment_attempts (user_id, assessment_id, started_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS submitted_assessments_by_course
ON assessment_attempts (assessment_id) WHERE status = 'submitted';
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS log_assessment_submission
AFTER UPDATE OF status ON assessment_attempts
WHEN OLD.status = 'active' AND NEW.status = 'submitted'
BEGIN
  INSERT INTO audit_events (user_id, action, details, created_at)
  SELECT NEW.user_id, 'Assessment submitted', title || ' · ' || NEW.score || '/' || NEW.total, NEW.submitted_at
  FROM courses WHERE slug = NEW.assessment_id;
END;
