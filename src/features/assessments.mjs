import { randomHex } from "../core/crypto.mjs";
import { HttpError } from "../core/http.mjs";
import { assessmentCatalog } from "./learning.mjs";

function assessmentDefinition(id) {
  const definition = assessmentCatalog.get(id);
  if (!definition) throw new HttpError(404, "Assessment not found.");
  return definition;
}

function attemptStatus(row, now) {
  return row.status === "active" && row.expires_at <= now ? "expired" : row.status;
}

function answerSet(questions, answers) {
  if (!Array.isArray(answers) || answers.length > questions.length) {
    throw new HttpError(400, "Send a valid set of answers.");
  }
  const options = new Map(questions.map(question => [question.id, question.options.length]));
  const chosen = new Map();
  for (const answer of answers) {
    if (!answer || !options.has(answer.questionId) || chosen.has(answer.questionId) ||
        !Number.isInteger(answer.optionIndex) || answer.optionIndex < 0 || answer.optionIndex >= options.get(answer.questionId)) {
      throw new HttpError(400, "Choose one valid option per answered question.");
    }
    chosen.set(answer.questionId, answer.optionIndex);
  }
  return chosen;
}

function gradeAssessment(questions, chosen) {
  const results = questions.map(question => ({
    questionId: question.id,
    correct: chosen.get(question.id) === question.answer,
    explanation: question.explanation,
  }));
  const score = results.filter(result => result.correct).length;
  const total = questions.length;
  const percentage = Math.round(100 * score / total);
  return { score, total, percentage, passed: percentage >= 70, results };
}

const sqliteAttemptSelect = `
  SELECT a.*, (SELECT json_group_array(json_object('questionId', d.question_id, 'optionIndex', d.option_index))
    FROM (SELECT question_id, option_index FROM assessment_answers WHERE attempt_id = a.id ORDER BY question_id) d) AS choices_json
  FROM assessment_attempts a`;

function attemptSelection(db, latest = false) {
  if (db.dialect !== "azure") return sqliteAttemptSelect;
  const top = latest ? " TOP (1)" : "";
  return `
    SELECT${top} a.*, (
      SELECT d.question_id AS questionId, d.option_index AS optionIndex
      FROM assessment_answers AS d WHERE d.attempt_id = a.id
      ORDER BY d.question_id FOR JSON PATH
    ) AS choices_json
    FROM assessment_attempts AS a`;
}

async function ownAttempt(db, user, id) {
  const row = await db.first(`${attemptSelection(db)} WHERE a.id = ? AND a.user_id = ?`, id, user.id);
  if (!row) throw new HttpError(404, "Assessment attempt not found.");
  return row;
}

function snapshotAttempt(row, now) {
  const definition = assessmentDefinition(row.assessment_id);
  const status = attemptStatus(row, now);
  return {
    attempt: {
      id: row.id,
      assessmentId: row.assessment_id,
      status,
      startedAt: row.started_at,
      expiresAt: row.expires_at,
      submittedAt: row.submitted_at,
    },
    assessment: definition.assessment,
    questions: definition.questions.map(({ id, prompt, options }) => ({ id, prompt, options })),
    answers: JSON.parse(row.choices_json ?? "[]"),
    serverTime: now,
    ...(status === "submitted" ? { result: JSON.parse(row.result_json) } : {}),
  };
}

export async function listAssessments(db, user, now) {
  const tieOrder = db.dialect === "azure"
    ? "CASE WHEN status = 'active' THEN 0 ELSE 1 END, id DESC"
    : "rowid DESC";
  const rows = await db.all(`
    WITH history AS (
      SELECT id, assessment_id, status, score, total, expires_at,
        ROW_NUMBER() OVER (PARTITION BY assessment_id ORDER BY started_at DESC, ${tieOrder}) AS rank_in_course,
        MAX(CASE WHEN status = 'submitted' THEN ROUND(100.0 * score / total, 0) END) OVER (PARTITION BY assessment_id) AS best
      FROM assessment_attempts WHERE user_id = ?
    )
    SELECT * FROM history WHERE rank_in_course = 1`, user.id);
  const latest = new Map(rows.map(row => [row.assessment_id, row]));
  return { assessments: Array.from(assessmentCatalog.values(), ({ assessment }) => {
    const row = latest.get(assessment.id);
    return {
      ...assessment,
      latestAttemptId: row?.id ?? null,
      latestStatus: row ? attemptStatus(row, now) : null,
      latestScore: row?.status === "submitted" ? Math.round(100 * row.score / row.total) : null,
      bestScore: row?.best ?? null,
    };
  }) };
}

function lockAssessmentUser(userId) {
  return ["SELECT id FROM users WITH (UPDLOCK, HOLDLOCK) WHERE id = ?", userId];
}

export async function startAssessment(db, user, id, now) {
  const { assessment } = assessmentDefinition(id);
  const expiresAt = new Date(Date.parse(now) + assessment.durationMinutes * 60000).toISOString();
  const azure = db.dialect === "azure";
  const updateLock = azure ? " WITH (UPDLOCK, HOLDLOCK)" : "";
  const attemptValues = [randomHex(16), user.id, id, now, expiresAt, assessment.questionCount];
  const insert = azure
    ? [`INSERT INTO assessment_attempts (id, user_id, assessment_id, status, started_at, expires_at, total)
      SELECT ?, ?, ?, 'active', ?, ?, ?
      WHERE NOT EXISTS (
        SELECT 1 FROM assessment_attempts WITH (UPDLOCK, HOLDLOCK)
        WHERE user_id = ? AND assessment_id = ? AND status = 'active'
      )`, ...attemptValues, user.id, id]
    : [`INSERT INTO assessment_attempts (id, user_id, assessment_id, status, started_at, expires_at, total)
      VALUES (?, ?, ?, 'active', ?, ?, ?)
      ON CONFLICT (user_id, assessment_id) WHERE status = 'active' DO NOTHING`, ...attemptValues];
  await db.batch([
    ...(azure ? [lockAssessmentUser(user.id)] : []),
    [`UPDATE assessment_attempts${updateLock} SET status = 'expired'
      WHERE user_id = ? AND assessment_id = ? AND status = 'active' AND expires_at <= ?`, user.id, id, now],
    insert,
  ]);
  const order = azure
    ? "a.started_at DESC, CASE WHEN a.status = 'active' THEN 0 ELSE 1 END, a.id DESC"
    : "a.started_at DESC, a.rowid DESC LIMIT 1";
  const row = await db.first(`
    ${attemptSelection(db, true)} WHERE a.user_id = ? AND a.assessment_id = ?
    ORDER BY ${order}`, user.id, id);
  return snapshotAttempt(row, new Date().toISOString());
}

export async function readAssessmentAttempt(db, user, id, now) {
  return snapshotAttempt(await ownAttempt(db, user, id), now);
}

function requireActiveAttempt(row, now) {
  if (attemptStatus(row, now) !== "active") {
    throw new HttpError(409, "This assessment attempt is no longer active.");
  }
}

const assessmentActiveFilter = "id = ? AND user_id = ? AND status = 'active' AND expires_at > ?";

function answerStatements(db, chosen, id, userId, now) {
  const active = `EXISTS (SELECT 1 FROM assessment_attempts WHERE ${assessmentActiveFilter})`;
  const statements = [
    [`DELETE FROM assessment_answers WHERE attempt_id = ? AND ${active}`, id, id, userId, now],
    ...Array.from(chosen, ([questionId, optionIndex]) => [
      `INSERT INTO assessment_answers (attempt_id, question_id, option_index)
       SELECT ?, ?, ? WHERE ${active}`,
      id, questionId, optionIndex, id, userId, now,
    ]),
  ];
  if (db.dialect === "azure") {
    // Share the lock order with startAssessment before editing saved answers.
    statements.unshift(lockAssessmentUser(userId));
  }
  return statements;
}

export async function saveAssessmentDraft(db, user, id, answers, now) {
  const row = await ownAttempt(db, user, id);
  requireActiveAttempt(row, now);
  const definition = assessmentDefinition(row.assessment_id);
  const chosen = answerSet(definition.questions, answers);
  const savedAt = new Date().toISOString();
  const results = await db.batch([
    ...answerStatements(db, chosen, id, user.id, savedAt),
    [`UPDATE assessment_attempts SET draft_saved_at = ? WHERE ${assessmentActiveFilter}`,
      savedAt, id, user.id, savedAt],
  ]);
  const result = results.at(-1);
  if (!(result.meta?.changes ?? result.changes)) {
    throw new HttpError(409, "This assessment attempt is no longer active.");
  }
  return { saved: true, expiresAt: row.expires_at };
}

export async function submitAssessment(db, user, id, answers, now) {
  const row = await ownAttempt(db, user, id);
  const definition = assessmentDefinition(row.assessment_id);
  if (row.status === "submitted") return JSON.parse(row.result_json);
  requireActiveAttempt(row, now);
  const chosen = answerSet(definition.questions, answers);
  const graded = gradeAssessment(definition.questions, chosen);
  const submittedAt = new Date().toISOString();
  const results = await db.batch([
    ...answerStatements(db, chosen, id, user.id, submittedAt),
    [`UPDATE assessment_attempts SET status = 'submitted', result_json = ?, score = ?, submitted_at = ?
      WHERE ${assessmentActiveFilter}`,
      JSON.stringify(graded), graded.score, submittedAt, id, user.id, submittedAt],
  ]);
  const result = results.at(-1);
  if (result.meta?.changes ?? result.changes) return graded;
  const current = await ownAttempt(db, user, id);
  if (current.status === "submitted") return JSON.parse(current.result_json);
  throw new HttpError(409, "This assessment attempt is no longer active.");
}

export async function assessmentReportData(db) {
  return db.all(`
    SELECT assessment_id AS courseSlug, COUNT(*) AS assessed,
      ROUND(AVG(100.0 * score / total), 0) AS assessmentAverage
    FROM assessment_attempts WHERE status = 'submitted'
    GROUP BY assessment_id`);
}
