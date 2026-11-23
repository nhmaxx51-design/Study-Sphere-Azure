CREATE TABLE IF NOT EXISTS study_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (
    length(title) BETWEEN 1 AND 120 AND title = trim(title)
    AND instr(title, char(0)) = 0
  ),
  due_date TEXT CHECK (
    due_date IS NULL OR (
      length(due_date) = 10 AND due_date >= '0001-01-01'
      AND date(due_date, '+0 days') IS due_date
    )
  ),
  created_at TEXT NOT NULL CHECK (
    length(created_at) = 24 AND strftime('%Y-%m-%dT%H:%M:%fZ', created_at) IS created_at
  ),
  completed_at TEXT CHECK (
    completed_at IS NULL OR (
      length(completed_at) = 24 AND strftime('%Y-%m-%dT%H:%M:%fZ', completed_at) IS completed_at
    )
  )
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS study_tasks_by_user
ON study_tasks (user_id, completed_at, due_date, id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS study_tasks_by_course
ON study_tasks (course_id);
