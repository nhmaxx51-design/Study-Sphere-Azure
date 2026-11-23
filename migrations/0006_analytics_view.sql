CREATE VIEW IF NOT EXISTS v_course_learning_metrics AS
WITH learning AS (
  SELECT l.course_id, p.user_id, COUNT(*) AS completions
  FROM lessons l
  JOIN lesson_progress p ON p.lesson_id = l.id
  GROUP BY l.course_id, p.user_id
), attempted AS (
  SELECT course_id, user_id, COUNT(*) AS attempts, SUM(100.0 * score / total) AS sum_scores
  FROM quiz_attempts
  GROUP BY course_id, user_id
), participants AS (
  SELECT course_id, user_id FROM learning
  UNION
  SELECT course_id, user_id FROM attempted
)
SELECT c.id AS course_id, c.slug, c.title, c.subject, COUNT(p.user_id) AS students,
  COALESCE(SUM(l.completions), 0) AS completions,
  COALESCE(SUM(a.attempts), 0) AS attempts,
  ROUND(SUM(a.sum_scores) / NULLIF(SUM(a.attempts), 0)) AS average_score
FROM courses c
LEFT JOIN participants p ON p.course_id = c.id
LEFT JOIN learning l ON l.course_id = c.id AND l.user_id = p.user_id
LEFT JOIN attempted a ON a.course_id = c.id AND a.user_id = p.user_id
GROUP BY c.id;
