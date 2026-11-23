-- Study Sphere reporting queries for the local SQLite demo.
-- The application applies the migrations and seeds the demo on the first sign-in.

-- Instructor course summary from the database view.
SELECT slug, title, subject, students, completions, attempts, average_score
FROM v_course_learning_metrics
ORDER BY course_id;

-- Progress per student and course, including courses with zero completions.
SELECT
  u.name AS student,
  c.slug AS course,
  COUNT(l.id) AS lessons,
  COUNT(p.lesson_id) AS completions,
  ROUND(100.0 * COUNT(p.lesson_id) / NULLIF(COUNT(l.id), 0), 1) AS completion_percent
FROM users AS u
CROSS JOIN courses AS c
LEFT JOIN lessons AS l ON l.course_id = c.id
LEFT JOIN lesson_progress AS p ON p.user_id = u.id AND p.lesson_id = l.id
WHERE u.role = 'student'
GROUP BY u.id, u.name, c.id, c.slug
ORDER BY u.name, c.id;

-- Submitted timed outcomes. Join on the course's unique slug.
SELECT
  c.slug AS course,
  COUNT(a.id) AS submissions,
  ROUND(AVG(100.0 * a.score / a.total), 1) AS average_percent
FROM courses AS c
LEFT JOIN assessment_attempts AS a ON a.assessment_id = c.slug
  AND a.status = 'submitted'
GROUP BY c.id, c.slug
ORDER BY c.id;

-- Application activity with the display name of each surviving actor.
SELECT
  e.created_at,
  COALESCE(u.name, 'Former user') AS actor,
  e.action,
  e.details
FROM audit_events AS e
LEFT JOIN users AS u ON u.id = e.user_id
ORDER BY e.created_at DESC, e.id DESC
LIMIT 20;

-- Mission results by learner and scenario. A learner may practise again.
SELECT
  u.name AS student,
  m.mission_slug,
  COUNT(*) AS attempts,
  ROUND(MAX(100.0 * m.score / m.total), 1) AS best_percent,
  MAX(m.created_at) AS latest_attempt
FROM mission_attempts AS m
JOIN users AS u ON u.id = m.user_id
GROUP BY u.id, u.name, m.mission_slug
ORDER BY u.name, m.mission_slug;

-- Planner workload by learner and optional course.
SELECT
  u.name AS student,
  COALESCE(c.slug, 'general') AS course,
  COUNT(*) AS tasks,
  SUM(t.completed_at IS NULL) AS open_tasks,
  MIN(CASE WHEN t.completed_at IS NULL THEN t.due_date END) AS next_due_date
FROM study_tasks AS t
JOIN users AS u ON u.id = t.user_id
LEFT JOIN courses AS c ON c.id = t.course_id
GROUP BY u.id, u.name, c.id, c.slug
ORDER BY u.name, c.id;
