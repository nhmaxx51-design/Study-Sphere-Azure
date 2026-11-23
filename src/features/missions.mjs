import { HttpError } from "../core/http.mjs";
import { missions } from "./mission-catalog.mjs";

const missionsBySlug = new Map(missions.map(mission => [mission.slug, mission]));

function missionDefinition(slug) {
  const mission = missionsBySlug.get(slug);
  if (!mission) throw new HttpError(404, "Mission not found.");
  return mission;
}

function missionSummary({ slug, title, description, difficulty, steps }, history) {
  return {
    slug,
    title,
    description,
    difficulty,
    subjects: steps.map(step => step.subject),
    stepCount: steps.length,
    attemptCount: history?.attemptCount ?? 0,
    bestScore: history?.bestScore ?? null,
  };
}

export async function listMissions(db, user) {
  const rows = await db.all(`
    SELECT mission_slug, COUNT(*) AS attemptCount,
      MAX(ROUND(100.0 * score / total, 0)) AS bestScore
    FROM mission_attempts WHERE user_id = ? GROUP BY mission_slug`, user.id);
  const history = new Map(rows.map(row => [row.mission_slug, row]));
  return { missions: missions.map(mission => missionSummary(mission, history.get(mission.slug))) };
}

export async function getMission(db, user, slug) {
  const mission = missionDefinition(slug);
  const azure = db.dialect === "azure";
  const history = await db.all(`
    SELECT ${azure ? "TOP (5) " : ""}score, total, created_at AS createdAt,
      COUNT(*) OVER () AS attemptCount,
      MAX(ROUND(100.0 * score / total, 0)) OVER () AS bestScore
    FROM mission_attempts WHERE user_id = ? AND mission_slug = ?
    ORDER BY created_at DESC, id DESC ${azure ? "" : "LIMIT 5"}`, user.id, slug);
  return {
    mission: missionSummary(mission, history[0]),
    steps: mission.steps.map(({ id, subject, prompt, options }) => ({ id, subject, prompt, options })),
    recentAttempts: history.map(({ score, total, createdAt }) => ({ score, total, createdAt })),
  };
}

export async function submitMission(db, user, slug, body, now) {
  const { steps } = missionDefinition(slug);
  const answers = body?.answers;
  if (!Array.isArray(answers) || answers.length !== steps.length) {
    throw new HttpError(400, "Answer every mission step before submitting.");
  }
  const stepsById = new Map(steps.map(step => [step.id, step]));
  const chosen = new Map();
  for (const answer of answers) {
    const step = stepsById.get(answer?.stepId);
    const optionIndex = answer?.optionIndex;
    if (!step || chosen.has(step.id) ||
        !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= step.options.length) {
      throw new HttpError(400, "Choose one valid option per mission step.");
    }
    chosen.set(step.id, optionIndex);
  }
  const results = steps.map(step => ({
    stepId: step.id,
    correct: chosen.get(step.id) === step.answer,
    explanation: step.explanation,
  }));
  const score = results.filter(result => result.correct).length;
  const total = steps.length;
  await db.run(`
    INSERT INTO mission_attempts (user_id, mission_slug, score, total, created_at)
    VALUES (?, ?, ?, ?, ?)`, user.id, slug, score, total, now);
  return { score, total, percentage: Math.round(100 * score / total), results };
}
