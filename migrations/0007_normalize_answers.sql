ALTER TABLE quiz_questions RENAME TO quiz_questions_legacy;
--> statement-breakpoint
CREATE TABLE quiz_questions (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position > 0),
  prompt TEXT NOT NULL,
  explanation TEXT NOT NULL,
  UNIQUE (course_id, position)
);
--> statement-breakpoint
CREATE TABLE quiz_options (
  question_id INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position BETWEEN 0 AND 31),
  label TEXT NOT NULL CHECK (length(label) > 0),
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  PRIMARY KEY (question_id, position)
);
--> statement-breakpoint
CREATE UNIQUE INDEX quiz_one_correct_option ON quiz_options (question_id) WHERE is_correct = 1;
--> statement-breakpoint
INSERT INTO quiz_questions (id, course_id, position, prompt, explanation)
SELECT id, course_id, position, prompt, explanation FROM quiz_questions_legacy;
--> statement-breakpoint
INSERT INTO quiz_options (question_id, position, label, is_correct)
SELECT question.id, choice.key, choice.value, choice.key = question.answer_index
FROM quiz_questions_legacy question JOIN json_each(question.options_json) choice;
--> statement-breakpoint
DROP TABLE quiz_questions_legacy;
--> statement-breakpoint
CREATE TABLE assessment_answers (
  attempt_id TEXT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL CHECK (question_id > 0),
  option_index INTEGER NOT NULL CHECK (option_index BETWEEN 0 AND 31),
  PRIMARY KEY (attempt_id, question_id)
);
--> statement-breakpoint
INSERT INTO assessment_answers (attempt_id, question_id, option_index)
SELECT attempt.id, json_extract(answer.value, '$.questionId'), json_extract(answer.value, '$.optionIndex')
FROM assessment_attempts attempt JOIN json_each(attempt.answers_json) answer;
--> statement-breakpoint
ALTER TABLE assessment_attempts DROP COLUMN answers_json;
--> statement-breakpoint
ALTER TABLE assessment_attempts ADD COLUMN draft_saved_at TEXT;
