SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;
GO

CREATE FUNCTION dbo.is_utc_timestamp (@value VARCHAR(24))
RETURNS BIT
WITH SCHEMABINDING
AS
BEGIN
  RETURN CASE
    WHEN DATALENGTH(@value) = 24
      AND @value COLLATE Latin1_General_100_BIN2 LIKE
        '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'
      AND TRY_CONVERT(DATETIME2(3), LEFT(@value, 23), 126) IS NOT NULL
    THEN 1 ELSE 0
  END;
END;
GO

CREATE FUNCTION dbo.is_valid_study_task_title (@value NVARCHAR(240))
RETURNS BIT
WITH SCHEMABINDING
AS
BEGIN
  DECLARE @length INT = LEN(@value COLLATE Latin1_General_100_CI_AS_SC);
  IF @length IS NULL OR @length < 1 OR @length > 120
    OR DATALENGTH(@value) <> DATALENGTH(LTRIM(RTRIM(@value)))
    RETURN 0;

  DECLARE @position INT = 1;
  WHILE @position <= @length
  BEGIN
    IF UNICODE(SUBSTRING(@value COLLATE Latin1_General_100_CI_AS_SC, @position, 1)) = 0
      RETURN 0;
    SET @position = @position + 1;
  END;
  RETURN 1;
END;
GO

CREATE TABLE dbo.users (
  id INT NOT NULL CONSTRAINT PK_users PRIMARY KEY,
  email NVARCHAR(254) COLLATE Latin1_General_100_CI_AS NOT NULL CONSTRAINT UQ_users_email UNIQUE,
  name NVARCHAR(160) NOT NULL,
  role VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL,
  password_salt VARCHAR(32) NOT NULL,
  password_hash VARCHAR(64) NOT NULL,
  CONSTRAINT CK_users_role CHECK (role IN ('student', 'instructor'))
);

CREATE TABLE dbo.courses (
  id INT NOT NULL CONSTRAINT PK_courses PRIMARY KEY,
  slug VARCHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT UQ_courses_slug UNIQUE,
  title NVARCHAR(160) NOT NULL,
  subject NVARCHAR(64) NOT NULL,
  description NVARCHAR(MAX) NOT NULL
);

CREATE TABLE dbo.lessons (
  id INT NOT NULL CONSTRAINT PK_lessons PRIMARY KEY,
  course_id INT NOT NULL,
  position INT NOT NULL,
  title NVARCHAR(160) NOT NULL,
  content NVARCHAR(MAX) NOT NULL,
  CONSTRAINT FK_lessons_course FOREIGN KEY (course_id) REFERENCES dbo.courses(id),
  CONSTRAINT CK_lessons_position CHECK (position > 0),
  CONSTRAINT UQ_lessons_course_position UNIQUE (course_id, position)
);

CREATE TABLE dbo.quiz_questions (
  id INT NOT NULL CONSTRAINT PK_quiz_questions PRIMARY KEY,
  course_id INT NOT NULL,
  position INT NOT NULL,
  prompt NVARCHAR(MAX) NOT NULL,
  explanation NVARCHAR(MAX) NOT NULL,
  CONSTRAINT FK_quiz_questions_course FOREIGN KEY (course_id) REFERENCES dbo.courses(id),
  CONSTRAINT CK_quiz_questions_position CHECK (position > 0),
  CONSTRAINT UQ_quiz_questions_course_position UNIQUE (course_id, position)
);

CREATE TABLE dbo.quiz_options (
  question_id INT NOT NULL,
  position INT NOT NULL,
  label NVARCHAR(MAX) NOT NULL,
  is_correct TINYINT NOT NULL,
  CONSTRAINT PK_quiz_options PRIMARY KEY (question_id, position),
  CONSTRAINT FK_quiz_options_question FOREIGN KEY (question_id) REFERENCES dbo.quiz_questions(id),
  CONSTRAINT CK_quiz_options_position CHECK (position BETWEEN 0 AND 31),
  CONSTRAINT CK_quiz_options_label CHECK (DATALENGTH(label) > 0),
  CONSTRAINT CK_quiz_options_is_correct CHECK (is_correct IN (0, 1))
);

CREATE TABLE dbo.lesson_progress (
  user_id INT NOT NULL,
  lesson_id INT NOT NULL,
  completed_at VARCHAR(24) NOT NULL,
  CONSTRAINT PK_lesson_progress PRIMARY KEY (user_id, lesson_id),
  CONSTRAINT FK_lesson_progress_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT FK_lesson_progress_lesson FOREIGN KEY (lesson_id) REFERENCES dbo.lessons(id),
  CONSTRAINT CK_lesson_progress_completed_at CHECK (dbo.is_utc_timestamp(completed_at) = 1)
);

CREATE TABLE dbo.quiz_attempts (
  id INT IDENTITY(1, 1) NOT NULL CONSTRAINT PK_quiz_attempts PRIMARY KEY,
  user_id INT NOT NULL,
  course_id INT NOT NULL,
  score INT NOT NULL,
  total INT NOT NULL,
  created_at VARCHAR(24) NOT NULL,
  CONSTRAINT FK_quiz_attempts_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT FK_quiz_attempts_course FOREIGN KEY (course_id) REFERENCES dbo.courses(id),
  CONSTRAINT CK_quiz_attempts_score CHECK (total > 0 AND score BETWEEN 0 AND total),
  CONSTRAINT CK_quiz_attempts_created_at CHECK (dbo.is_utc_timestamp(created_at) = 1)
);

CREATE TABLE dbo.sessions (
  token_hash VARCHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT PK_sessions PRIMARY KEY,
  user_id INT NOT NULL,
  expires_at VARCHAR(24) NOT NULL,
  CONSTRAINT FK_sessions_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT CK_sessions_expires_at CHECK (dbo.is_utc_timestamp(expires_at) = 1)
);

CREATE TABLE dbo.audit_events (
  id INT IDENTITY(1, 1) NOT NULL CONSTRAINT PK_audit_events PRIMARY KEY,
  user_id INT NULL,
  action NVARCHAR(64) NOT NULL,
  details NVARCHAR(MAX) NOT NULL,
  created_at VARCHAR(24) NOT NULL,
  CONSTRAINT FK_audit_events_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT CK_audit_events_created_at CHECK (dbo.is_utc_timestamp(created_at) = 1)
);

CREATE TABLE dbo.content_releases (
  name VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT PK_content_releases PRIMARY KEY,
  applied_at VARCHAR(24) NOT NULL,
  CONSTRAINT CK_content_releases_applied_at CHECK (dbo.is_utc_timestamp(applied_at) = 1)
);

CREATE TABLE dbo.assessment_attempts (
  id VARCHAR(32) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT PK_assessment_attempts PRIMARY KEY,
  user_id INT NOT NULL,
  assessment_id VARCHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
  status VARCHAR(12) COLLATE Latin1_General_100_BIN2 NOT NULL,
  started_at VARCHAR(24) NOT NULL,
  expires_at VARCHAR(24) NOT NULL,
  submitted_at VARCHAR(24) NULL,
  result_json NVARCHAR(MAX) NULL,
  score INT NULL,
  total INT NOT NULL,
  draft_saved_at VARCHAR(24) NULL,
  CONSTRAINT FK_assessment_attempts_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT FK_assessment_attempts_course FOREIGN KEY (assessment_id) REFERENCES dbo.courses(slug),
  CONSTRAINT CK_assessment_attempts_total CHECK (total > 0),
  CONSTRAINT CK_assessment_attempts_dates CHECK (
    dbo.is_utc_timestamp(started_at) = 1 AND dbo.is_utc_timestamp(expires_at) = 1
    AND expires_at > started_at
    AND (submitted_at IS NULL OR dbo.is_utc_timestamp(submitted_at) = 1)
    AND (draft_saved_at IS NULL OR dbo.is_utc_timestamp(draft_saved_at) = 1)
  ),
  CONSTRAINT CK_assessment_attempts_result_json CHECK (result_json IS NULL OR ISJSON(result_json, OBJECT) = 1),
  CONSTRAINT CK_assessment_attempts_state CHECK (
    (status = 'submitted' AND submitted_at IS NOT NULL AND submitted_at >= started_at
      AND submitted_at < expires_at AND score IS NOT NULL AND score BETWEEN 0 AND total
      AND result_json IS NOT NULL
      AND ISNULL(TRY_CONVERT(INT, JSON_VALUE(result_json, '$.score')), -1) = score
      AND ISNULL(TRY_CONVERT(INT, JSON_VALUE(result_json, '$.total')), -1) = total)
    OR (status IN ('active', 'expired') AND submitted_at IS NULL AND score IS NULL AND result_json IS NULL)
  )
);

CREATE TABLE dbo.assessment_answers (
  attempt_id VARCHAR(32) COLLATE Latin1_General_100_BIN2 NOT NULL,
  question_id INT NOT NULL,
  option_index INT NOT NULL,
  CONSTRAINT PK_assessment_answers PRIMARY KEY (attempt_id, question_id),
  CONSTRAINT FK_assessment_answers_attempt FOREIGN KEY (attempt_id) REFERENCES dbo.assessment_attempts(id),
  CONSTRAINT CK_assessment_answers_question CHECK (question_id > 0),
  CONSTRAINT CK_assessment_answers_option CHECK (option_index BETWEEN 0 AND 31)
);

CREATE TABLE dbo.feedback_reviews (
  user_id INT NOT NULL CONSTRAINT PK_feedback_reviews PRIMARY KEY,
  rating TINYINT NOT NULL,
  comment NVARCHAR(500) NOT NULL CONSTRAINT DF_feedback_reviews_comment DEFAULT (N''),
  updated_at VARCHAR(24) NOT NULL,
  CONSTRAINT FK_feedback_reviews_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT CK_feedback_reviews_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT CK_feedback_reviews_updated_at CHECK (dbo.is_utc_timestamp(updated_at) = 1)
);

CREATE TABLE dbo.mission_attempts (
  id INT IDENTITY(1, 1) NOT NULL CONSTRAINT PK_mission_attempts PRIMARY KEY,
  user_id INT NOT NULL,
  mission_slug VARCHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
  score INT NOT NULL,
  total INT NOT NULL,
  created_at VARCHAR(24) NOT NULL,
  CONSTRAINT FK_mission_attempts_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT CK_mission_attempts_slug CHECK (
    DATALENGTH(mission_slug) BETWEEN 1 AND 64
    AND mission_slug NOT LIKE '%[^a-z0-9-]%'
    AND mission_slug NOT LIKE '-%'
    AND mission_slug NOT LIKE '%-'
  ),
  CONSTRAINT CK_mission_attempts_score CHECK (total BETWEEN 3 AND 4 AND score BETWEEN 0 AND total),
  CONSTRAINT CK_mission_attempts_created_at CHECK (dbo.is_utc_timestamp(created_at) = 1)
);

CREATE TABLE dbo.study_tasks (
  id INT IDENTITY(1, 1) NOT NULL CONSTRAINT PK_study_tasks PRIMARY KEY,
  user_id INT NOT NULL,
  course_id INT NULL,
  title NVARCHAR(240) NOT NULL,
  due_date VARCHAR(10) NULL,
  created_at VARCHAR(24) NOT NULL,
  completed_at VARCHAR(24) NULL,
  CONSTRAINT FK_study_tasks_user FOREIGN KEY (user_id) REFERENCES dbo.users(id),
  CONSTRAINT FK_study_tasks_course FOREIGN KEY (course_id) REFERENCES dbo.courses(id),
  CONSTRAINT CK_study_tasks_title CHECK (dbo.is_valid_study_task_title(title) = 1),
  CONSTRAINT CK_study_tasks_due_date CHECK (
    due_date IS NULL OR (
      DATALENGTH(due_date) = 10
      AND due_date COLLATE Latin1_General_100_BIN2 LIKE '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
      AND TRY_CONVERT(DATE, due_date, 23) IS NOT NULL
    )
  ),
  CONSTRAINT CK_study_tasks_created_at CHECK (dbo.is_utc_timestamp(created_at) = 1),
  CONSTRAINT CK_study_tasks_completed_at CHECK (completed_at IS NULL OR dbo.is_utc_timestamp(completed_at) = 1)
);

CREATE UNIQUE INDEX quiz_one_correct_option ON dbo.quiz_options (question_id) WHERE is_correct = 1;
CREATE INDEX lesson_progress_by_lesson ON dbo.lesson_progress (lesson_id);
CREATE INDEX quiz_attempts_by_user_course ON dbo.quiz_attempts (user_id, course_id);
CREATE INDEX quiz_attempts_by_course_user ON dbo.quiz_attempts (course_id, user_id);
CREATE INDEX sessions_by_expiry ON dbo.sessions (expires_at);
CREATE INDEX audit_events_by_user ON dbo.audit_events (user_id, created_at DESC, id DESC);
CREATE INDEX audit_events_by_time ON dbo.audit_events (created_at DESC, id DESC);
CREATE UNIQUE INDEX one_active_assessment ON dbo.assessment_attempts (user_id, assessment_id) WHERE status = 'active';
CREATE INDEX assessment_attempts_by_user ON dbo.assessment_attempts (user_id, assessment_id, started_at DESC, id DESC);
CREATE INDEX submitted_assessments_by_course ON dbo.assessment_attempts (assessment_id) WHERE status = 'submitted';
CREATE INDEX feedback_by_date ON dbo.feedback_reviews (updated_at DESC, user_id DESC);
CREATE INDEX mission_attempts_by_user ON dbo.mission_attempts (user_id, mission_slug, created_at DESC, id DESC);
CREATE INDEX study_tasks_by_user ON dbo.study_tasks (user_id, completed_at, due_date, id);
CREATE INDEX study_tasks_by_course ON dbo.study_tasks (course_id);
GO

CREATE VIEW dbo.v_course_learning_metrics
AS
WITH learning AS (
  SELECT l.course_id, p.user_id, COUNT(*) AS completions
  FROM dbo.lessons AS l
  JOIN dbo.lesson_progress AS p ON p.lesson_id = l.id
  GROUP BY l.course_id, p.user_id
), attempted AS (
  SELECT course_id, user_id, COUNT(*) AS attempts,
    SUM(CONVERT(DECIMAL(19, 8), 100.0 * score / NULLIF(total, 0))) AS sum_scores
  FROM dbo.quiz_attempts
  GROUP BY course_id, user_id
), participants AS (
  SELECT course_id, user_id FROM learning
  UNION
  SELECT course_id, user_id FROM attempted
)
SELECT c.id AS course_id, c.slug, c.title, c.subject, COUNT(p.user_id) AS students,
  COALESCE(SUM(l.completions), 0) AS completions,
  COALESCE(SUM(a.attempts), 0) AS attempts,
  CONVERT(INT, ROUND(SUM(a.sum_scores) / NULLIF(SUM(a.attempts), 0), 0)) AS average_score
FROM dbo.courses AS c
LEFT JOIN participants AS p ON p.course_id = c.id
LEFT JOIN learning AS l ON l.course_id = c.id AND l.user_id = p.user_id
LEFT JOIN attempted AS a ON a.course_id = c.id AND a.user_id = p.user_id
GROUP BY c.id, c.slug, c.title, c.subject;
GO

CREATE TRIGGER dbo.log_lesson_completion
ON dbo.lesson_progress
AFTER INSERT
AS
BEGIN
  SET NOCOUNT ON;
  INSERT INTO dbo.audit_events (user_id, action, details, created_at)
  SELECT i.user_id, N'Lesson completed', l.title, i.completed_at
  FROM inserted AS i
  JOIN dbo.lessons AS l ON l.id = i.lesson_id;
END;
GO

CREATE TRIGGER dbo.log_quiz_submission
ON dbo.quiz_attempts
AFTER INSERT
AS
BEGIN
  SET NOCOUNT ON;
  INSERT INTO dbo.audit_events (user_id, action, details, created_at)
  SELECT i.user_id, N'Quiz submitted', CONCAT(c.title, N' · ', i.score, N'/', i.total), i.created_at
  FROM inserted AS i
  JOIN dbo.courses AS c ON c.id = i.course_id;
END;
GO

CREATE TRIGGER dbo.log_assessment_submission
ON dbo.assessment_attempts
AFTER UPDATE
AS
BEGIN
  SET NOCOUNT ON;
  INSERT INTO dbo.audit_events (user_id, action, details, created_at)
  SELECT i.user_id, N'Assessment submitted', CONCAT(c.title, N' · ', i.score, N'/', i.total), i.submitted_at
  FROM inserted AS i
  JOIN deleted AS d ON d.id = i.id
  JOIN dbo.courses AS c ON c.slug = i.assessment_id
  WHERE d.status = 'active' AND i.status = 'submitted';
END;
GO

CREATE TRIGGER dbo.log_mission_completion
ON dbo.mission_attempts
AFTER INSERT
AS
BEGIN
  SET NOCOUNT ON;
  INSERT INTO dbo.audit_events (user_id, action, details, created_at)
  SELECT i.user_id, N'Mission completed', CONCAT(REPLACE(i.mission_slug, '-', ' '), N' · ', i.score, N'/', i.total), i.created_at
  FROM inserted AS i;
END;
GO
