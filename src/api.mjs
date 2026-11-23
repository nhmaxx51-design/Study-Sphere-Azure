import { digest, equalTokens, passwordHash, randomHex } from "./core/crypto.mjs";
import { database, seed, seedExpansion } from "./data/db.mjs";
import { HttpError } from "./core/http.mjs";
import { learningLibrary } from "./features/learning.mjs";
import { getMission, listMissions, submitMission } from "./features/missions.mjs";
import { addStudyTask, getStudyPlan, removeStudyTask, updateStudyTask } from "./features/planner.mjs";
import { feedbackReport, readFeedback, saveFeedback } from "./features/feedback.mjs";
import { assessmentReportData, listAssessments, readAssessmentAttempt, saveAssessmentDraft, startAssessment, submitAssessment } from "./features/assessments.mjs";

const lifetimeSeconds = 8 * 60 * 60;
const bodyLimit = 8192;
const dummySalt = "00000000000000000000000000000000";
const auditInsert = "INSERT INTO audit_events (user_id, action, details, created_at) VALUES (?, ?, ?, ?)";

export function responseHeaders() {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; object-src 'none'",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
}

function json(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: { ...responseHeaders(), "Cache-Control": "no-store", ...headers },
  });
}

function cookieName(url) {
  return url.protocol === "https:" ? "__Host-sphere_session" : "sphere_session";
}

function sessionCookie(url, value, age) {
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return `${cookieName(url)}=${value}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${secure}`;
}

function requireSameOrigin(request, url) {
  if (request.headers.get("origin") !== url.origin) {
    throw new HttpError(403, "This action must come from Study Sphere.");
  }
}

async function readObject(request) {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new HttpError(415, "Send a JSON body.");
  if (Number(request.headers.get("content-length")) > bodyLimit) throw new HttpError(413, "Request is too large.");
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let raw = "";
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bodyLimit) {
        await reader.cancel();
        throw new HttpError(413, "Request is too large.");
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  }
  try {
    const body = JSON.parse(raw);
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {
    // An invalid JSON document is handled with the same response as a non-object.
  }
  throw new HttpError(400, "Send a valid JSON object.");
}

const csrfFor = token => digest(`study-sphere/csrf:${token}`);

async function readSession(request, url, db, now) {
  const prefix = cookieName(url) + "=";
  const cookie = request.headers.get("cookie")?.split(";").map(value => value.trim())
    .find(value => value.startsWith(prefix));
  const token = cookie?.slice(prefix.length);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const tokenHash = await digest(token);
  const user = await db.first(`
    SELECT u.id, u.name, u.email, u.role
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`, tokenHash, now);
  if (!user) return null;
  return { user, tokenHash, csrfToken: await csrfFor(token) };
}

async function login(request, url, db, now) {
  const { email, password } = await readObject(request);
  if (typeof email !== "string" || email.length > 254 || typeof password !== "string" || password.length > 256) {
    throw new HttpError(400, "Enter an email and password.");
  }

  const user = await db.first(`
    SELECT id, name, email, role, password_salt, password_hash FROM users WHERE email = ?`, email.trim());
  if (user) {
    const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const recent = await db.first(`
      SELECT COUNT(*) AS total FROM audit_events
      WHERE user_id = ? AND action = 'Sign-in unsuccessful' AND created_at > ?`, user.id, cutoff);
    if (recent.total >= 8) throw new HttpError(429, "Too many sign-in attempts. Try again in five minutes.");
  }

  const candidate = await passwordHash(password, user?.password_salt ?? dummySalt);
  const valid = equalTokens(candidate, user?.password_hash ?? dummySalt.repeat(2));
  if (!user || !valid) {
    if (user) await db.run(auditInsert, user.id, "Sign-in unsuccessful", "Incorrect demo credentials", now);
    throw new HttpError(401, "The email or password is incorrect.");
  }

  const token = randomHex(32);
  const expiry = new Date(Date.now() + lifetimeSeconds * 1000).toISOString();
  const prior = await readSession(request, url, db, now);
  const commands = [
    ["DELETE FROM sessions WHERE expires_at <= ?", now],
    ["INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)", await digest(token), user.id, expiry],
    [auditInsert, user.id, "Signed in", "Demo account", now],
  ];
  if (prior) commands.push(["DELETE FROM sessions WHERE token_hash = ?", prior.tokenHash]);
  await db.batch(commands);

  return json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    csrfToken: await csrfFor(token),
  }, 200, { "Set-Cookie": sessionCookie(url, token, lifetimeSeconds) });
}

async function studentDashboard(db, user) {
  const azure = db.dialect === "azure";
  const roundPrecision = azure ? ", 0" : "";
  const [courses, activity, stats] = await Promise.all([
    db.all(`
      SELECT c.id, c.slug, c.title, c.subject, c.description,
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lessonCount,
        (SELECT COUNT(*) FROM lessons l JOIN lesson_progress p ON p.lesson_id = l.id
          WHERE l.course_id = c.id AND p.user_id = ?) AS completedCount,
        (SELECT MAX(ROUND(100.0 * a.score / a.total${roundPrecision})) FROM quiz_attempts a
          WHERE a.course_id = c.id AND a.user_id = ?) AS bestScore
      FROM courses c ORDER BY c.id`, user.id, user.id),
    db.all(`
      SELECT ${azure ? "TOP (6) " : ""}action, details, created_at AS createdAt FROM audit_events
      WHERE user_id = ? AND action IN ('Lesson completed', 'Quiz submitted', 'Assessment submitted', 'Mission completed')
      ORDER BY created_at DESC, id DESC${azure ? "" : " LIMIT 6"}`, user.id),
    db.first(`
      SELECT
        (SELECT COUNT(*) FROM lesson_progress WHERE user_id = ?) AS completedLessons,
        (SELECT COUNT(*) FROM lessons) AS totalLessons,
        COUNT(*) AS quizAttempts,
        ROUND(AVG(100.0 * score / total)${roundPrecision}) AS averageScore,
        (SELECT COUNT(*) FROM assessment_attempts WHERE user_id = ? AND status = 'submitted') AS assessmentAttempts
      FROM quiz_attempts WHERE user_id = ?`, user.id, user.id, user.id),
  ]);
  return { user, courses, activity, stats };
}

async function courseBySlug(db, slug) {
  const course = await db.first("SELECT id,slug,title,subject,description FROM courses WHERE slug = ?", slug);
  if (!course) throw new HttpError(404, "Course not found.");
  return course;
}

async function courseDetail(db, slug, user) {
  const course = await courseBySlug(db, slug);
  const [lessons, quizRows] = await Promise.all([
    db.all(`
      SELECT l.id, l.title, l.content, CASE WHEN p.user_id IS NULL THEN 0 ELSE 1 END AS completed
      FROM lessons l LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = ?
      WHERE l.course_id = ? ORDER BY l.position`, user.id, course.id),
    db.all(`
      SELECT q.id, q.prompt, o.label
      FROM quiz_questions q LEFT JOIN quiz_options o ON o.question_id = q.id
      WHERE q.course_id = ? ORDER BY q.position, o.position`, course.id),
  ]);
  const quiz = new Map();
  for (const { id, prompt, label } of quizRows) {
    if (!quiz.has(id)) quiz.set(id, { id, prompt, options: [] });
    if (label !== null) quiz.get(id).options.push(label);
  }
  return {
    course,
    lessons: lessons.map(lesson => ({ ...lesson, completed: Boolean(lesson.completed) })),
    quiz: Array.from(quiz.values()),
  };
}

async function completeLesson(db, id, user, now) {
  const lesson = await db.first("SELECT id FROM lessons WHERE id = ?", id);
  if (!lesson) throw new HttpError(404, "Lesson not found.");
  if (db.dialect === "azure") {
    await db.run(`
      INSERT INTO lesson_progress (user_id,lesson_id,completed_at)
      SELECT ?, ?, ? WHERE NOT EXISTS (
        SELECT 1 FROM lesson_progress WITH (UPDLOCK, HOLDLOCK) WHERE user_id = ? AND lesson_id = ?
      )`, user.id, id, now, user.id, id);
  } else {
    await db.run("INSERT OR IGNORE INTO lesson_progress (user_id,lesson_id,completed_at) VALUES (?,?,?)", user.id, id, now);
  }
  return { completed: true };
}

async function submitQuiz(request, db, slug, user, now) {
  const { answers } = await readObject(request);
  const course = await courseBySlug(db, slug);
  const questions = await db.all(`
    SELECT q.id, q.explanation, COUNT(o.position) AS optionCount,
      MAX(CASE WHEN o.is_correct = 1 THEN o.position END) AS answer_index
    FROM quiz_questions q JOIN quiz_options o ON o.question_id = q.id
    WHERE q.course_id = ? GROUP BY q.id, q.explanation, q.position ORDER BY q.position`, course.id);
  const total = questions.length;
  if (!total || !Array.isArray(answers) || answers.length !== total ||
      answers.some(answer => !answer || !Number.isSafeInteger(answer.questionId) || !Number.isInteger(answer.optionIndex))) {
    throw new HttpError(400, "Choose one valid option for every question.");
  }
  const choices = new Map(answers.map(answer => [answer.questionId, answer.optionIndex]));
  if (questions.some(q => !choices.has(q.id) || choices.get(q.id) < 0 || choices.get(q.id) >= q.optionCount)) {
    throw new HttpError(400, "Choose one valid option for every question.");
  }

  const results = questions.map(q => ({
    questionId: q.id,
    correct: choices.get(q.id) === q.answer_index,
    explanation: q.explanation,
  }));
  const score = results.filter(result => result.correct).length;
  await db.run("INSERT INTO quiz_attempts (user_id,course_id,score,total,created_at) VALUES (?,?,?,?,?)", user.id, course.id, score, total, now);
  return { score, total, results };
}

async function instructorDashboard(db) {
  const azure = db.dialect === "azure";
  const [summary, courses, audit, assessmentRows, feedback] = await Promise.all([
    db.first(`
      SELECT (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
        (SELECT COUNT(*) FROM courses) AS courses, (SELECT COUNT(*) FROM lesson_progress) AS completions,
        (SELECT COUNT(*) FROM quiz_attempts) AS attempts`),
    db.all(`
      SELECT course_id AS id, slug, title, subject, students, completions, attempts, average_score AS averageScore
      FROM v_course_learning_metrics ORDER BY course_id`),
    db.all(`
      SELECT ${azure ? "TOP (20) " : ""}COALESCE(u.name, 'Former user') AS actor, e.action, e.details, e.created_at AS createdAt
      FROM audit_events e LEFT JOIN users u ON u.id = e.user_id
      ORDER BY e.created_at DESC, e.id DESC${azure ? "" : " LIMIT 20"}`),
    assessmentReportData(db),
    feedbackReport(db),
  ]);
  const assessmentByCourse = new Map(assessmentRows.map(row => [row.courseSlug, row]));
  const assessmentAttempts = assessmentRows.reduce((sum, row) => sum + row.assessed, 0);
  return {
    summary: { ...summary, assessmentAttempts },
    feedback,
    courses: courses.map(course => ({
      ...course,
      assessed: assessmentByCourse.get(course.slug)?.assessed ?? 0,
      assessmentAverage: assessmentByCourse.get(course.slug)?.assessmentAverage ?? null,
    })),
    audit,
  };
}

function requireRole(session, role) {
  if (session.user.role !== role) throw new HttpError(403, "This action is unavailable for your role.");
}

export async function handleApi(request, binding) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const now = new Date().toISOString();

  try {
    if (method !== "GET" && method !== "POST") throw new HttpError(405, "Method not allowed.");
    if (method === "POST") requireSameOrigin(request, url);
    const db = database(binding);
    if (method === "POST" && path === "/api/login") {
      await seed(db);
      await seedExpansion(db);
      return await login(request, url, db, now);
    }

    const session = await readSession(request, url, db, now);
    if (method === "GET" && path === "/api/session") {
      return json(session ? { user: session.user, csrfToken: session.csrfToken } : { user: null });
    }
    if (!session) throw new HttpError(401, "Sign in to continue.");
    const { user } = session;
    if (method === "POST" && !equalTokens(request.headers.get("x-csrf-token"), session.csrfToken)) {
      throw new HttpError(403, "Your session could not verify this action. Refresh and try again.");
    }

    if (method === "POST" && path === "/api/logout") {
      await db.batch([
        ["DELETE FROM sessions WHERE token_hash = ?", session.tokenHash],
        [auditInsert, user.id, "Signed out", "Demo account", now],
      ]);
      return json({ user: null }, 200, { "Set-Cookie": sessionCookie(url, "", 0) });
    }
    if (path === "/api/feedback") {
      requireRole(session, "student");
      if (method === "GET") return json(await readFeedback(db, user));
      return json(await saveFeedback(db, user, await readObject(request), now));
    }

    await seedExpansion(db);
    if (method === "GET" && path === "/api/library") return json(learningLibrary());
    if (method === "GET" && path === "/api/missions") return json(await listMissions(db, user));
    const mission = path.match(/^\/api\/missions\/([a-z0-9-]+)(?:\/(submit))?$/);
    if (mission) {
      if (method === "GET" && !mission[2]) return json(await getMission(db, user, mission[1]));
      if (method === "POST" && mission[2]) {
        requireRole(session, "student");
        return json(await submitMission(db, user, mission[1], await readObject(request), now));
      }
    }

    if (path === "/api/study-plan") {
      requireRole(session, "student");
      if (method === "GET") return json(await getStudyPlan(db, user));
      return json(await addStudyTask(db, user, await readObject(request), now), 201);
    }
    const task = path.match(/^\/api\/study-plan\/([0-9]{1,12})(?:\/(delete))?$/);
    if (method === "POST" && task) {
      requireRole(session, "student");
      const id = Number(task[1]);
      if (task[2]) return json(await removeStudyTask(db, user, id));
      return json(await updateStudyTask(db, user, id, await readObject(request), now));
    }

    if (method === "GET" && path === "/api/assessments") return json(await listAssessments(db, user, now));

    const assessmentStart = path.match(/^\/api\/assessments\/([a-z0-9-]+)\/start$/);
    if (method === "POST" && assessmentStart) {
      requireRole(session, "student");
      return json(await startAssessment(db, user, assessmentStart[1], now));
    }

    const attempt = path.match(/^\/api\/assessments\/attempts\/([a-f0-9]{32})(?:\/(draft|submit))?$/);
    if (attempt) {
      requireRole(session, "student");
      if (method === "GET" && !attempt[2]) return json(await readAssessmentAttempt(db, user, attempt[1], now));
      if (method === "POST" && attempt[2]) {
        const { answers } = await readObject(request);
        const action = attempt[2] === "draft" ? saveAssessmentDraft : submitAssessment;
        return json(await action(db, user, attempt[1], answers, now));
      }
    }

    if (method === "GET" && path === "/api/dashboard") {
      return json(await studentDashboard(db, user));
    }
    if (method === "GET" && path === "/api/instructor") {
      requireRole(session, "instructor");
      return json(await instructorDashboard(db));
    }

    const course = path.match(/^\/api\/courses\/([a-z0-9-]+)$/);
    if (method === "GET" && course) return json(await courseDetail(db, course[1], user));

    const lesson = path.match(/^\/api\/lessons\/([0-9]{1,9})\/complete$/);
    if (method === "POST" && lesson) {
      requireRole(session, "student");
      return json(await completeLesson(db, Number(lesson[1]), user, now));
    }

    const quiz = path.match(/^\/api\/courses\/([a-z0-9-]+)\/quiz$/);
    if (method === "POST" && quiz) {
      requireRole(session, "student");
      return json(await submitQuiz(request, db, quiz[1], user, now));
    }
    throw new HttpError(404, "Page not found.");
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error("Study Sphere request failed", error);
    return json({ error: "The request could not be processed. Try again." }, 500);
  }
}
