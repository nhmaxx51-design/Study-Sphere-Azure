CREATE TABLE IF NOT EXISTS feedback_reviews (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5 AND typeof(rating) = 'integer'),
  comment TEXT NOT NULL DEFAULT '' CHECK (length(comment) <= 500),
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS feedback_by_date ON feedback_reviews (updated_at DESC);
