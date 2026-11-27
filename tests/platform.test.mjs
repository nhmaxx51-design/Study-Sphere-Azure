import test from "node:test";
import assert from "node:assert/strict";
import { handleApi } from "../src/api.mjs";
import { createSite } from "../src/core/site.mjs";
import { curriculum } from "../src/content/curriculum.mjs";
import { extensions } from "../src/content/expansion.mjs";
import { missions } from "../src/features/mission-catalog.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sqlite } from "../src/data/sqlite.mjs";

const origin = "https://study-sphere.test";
const learner = { email: "learner@studysphere.test", password: "Sphere-Learn-2026" };
const instructor = { email: "instructor@studysphere.test", password: "Sphere-Teach-2026" };

test("reuses static assets in warm Vercel instances", async t => {
  const previousVercel = process.env.VERCEL;
  process.env.VERCEL = "1";
  t.after(() => {
    if (previousVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previousVercel;
  });

  const reads = new Map();
  const assets = new Map([
    ["/index.html", { body: "<main>Study Sphere</main>", type: "text/html" }],
    ["/studio-runner.html", { body: '<script src="/studio-runner.js" defer></script>', type: "text/html" }],
    ["/studio-runner.js", { body: "self.addEventListener('message', () => {});", type: "application/javascript" }],
  ]);
  const site = createSite(async path => {
    reads.set(path, (reads.get(path) || 0) + 1);
    return assets.get(path) || null;
  });
  const request = new Request(origin + "/");

  const first = await site(request, null);
  const second = await site(request, null);

  assert.equal(first.status, 200);
  assert.equal(reads.get("/index.html"), 1);
  assert.equal(first.headers.get("cache-control"), "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  assert.equal(second.headers.get("cache-control"), first.headers.get("cache-control"));

  const runnerRequest = new Request(origin + "/studio-runner.html");
  const runnerFirst = await site(runnerRequest, null);
  const runnerSecond = await site(runnerRequest, null);
  const runnerHtml = await runnerFirst.text();
  assert.match(runnerHtml, /<script>self\.addEventListener/);
  assert.equal(await runnerSecond.text(), runnerHtml);
  assert.equal(reads.get("/studio-runner.html"), 1);
  assert.equal(reads.get("/studio-runner.js"), 1);
});

function fixture(t, db = sqlite(":memory:")) {
  t.after(() => db.close());
  return (path, { method = "GET", body, session, requestOrigin = origin, csrf = session?.token } = {}) => {
    const headers = {};
    if (method === "POST") headers.origin = requestOrigin;
    if (body !== undefined) headers["content-type"] = "application/json";
    if (session) headers.cookie = session.cookie;
    if (csrf) headers["x-csrf-token"] = csrf;
    return handleApi(new Request(origin + "/api" + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    }), db);
  };
}

async function signIn(request, credentials) {
  const response = await request("/login", { method: "POST", body: credentials });
  assert.equal(response.status, 200);
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /^__Host-sphere_session=[a-f0-9]{64}; Path=\/; Max-Age=28800; HttpOnly; SameSite=Lax; Secure$/);
  const data = await response.json();
  return { user: data.user, cookie: cookie.split(";")[0], token: data.csrfToken };
}

test("protects sessions, CSRF and origin while clearing a logged-out session", async t => {
  const request = fixture(t);
  assert.deepEqual(await (await request("/session")).json(), { user: null });
  assert.equal((await request("/dashboard")).status, 401);
  const incorrect = await request("/login", { method: "POST", body: { ...learner, password: "wrong" } });
  assert.equal(incorrect.status, 401);
  const session = await signIn(request, learner);
  assert.equal(session.user.role, "student");
  assert.equal((await request("/instructor", { session })).status, 403);
  assert.equal((await request("/lessons/103/complete", { method: "POST", session, csrf: "bad" })).status, 403);
  assert.equal((await request("/lessons/103/complete", { method: "POST", session, requestOrigin: "https://example.test" })).status, 403);
  assert.equal((await request("/logout", { method: "POST", session })).status, 200);
  assert.equal((await request("/dashboard", { session })).status, 401);
});

test("persistently records one completion, grades a quiz, and exposes aggregates to an instructor", async t => {
  const request = fixture(t);
  const student = await signIn(request, learner);
  const teacher = await signIn(request, instructor);
  assert.equal(teacher.user.role, "instructor");
  const before = await (await request("/dashboard", { session: student })).json();
  assert.equal(before.stats.completedLessons, 3);
  assert.equal(before.stats.totalLessons, 24);
  assert.deepEqual(before.courses.map(course => course.slug), ["dp-900", "cloud-security", "system-design", "dbms"]);
  assert.equal((await request("/lessons/103/complete", { method: "POST", session: teacher })).status, 403);
  for (let i = 0; i < 2; i++) {
    assert.equal((await request("/lessons/103/complete", { method: "POST", session: student })).status, 200);
  }

  const course = await (await request("/courses/dp-900", { session: student })).json();
  assert.equal(course.lessons.filter(lesson => lesson.completed).length, 3);
  assert.equal(course.lessons.length, 6);
  assert.equal(course.quiz.length, 6);
  assert.deepEqual(Object.keys(course.quiz[0]), ["id", "prompt", "options"]);
  const answerKey = [...curriculum[0].quiz, ...extensions["dp-900"].practice];
  const answers = course.quiz.map((question, index) => ({
    questionId: question.id, optionIndex: answerKey[index].answer,
  }));
  const body = { answers };
  assert.equal((await request("/courses/dp-900/quiz", { method: "POST", session: student, body: { answers: answers.slice(0, 2) } })).status, 400);
  assert.equal((await request("/courses/dp-900/quiz", { method: "POST", session: teacher, body })).status, 403);
  const quiz = await (await request("/courses/dp-900/quiz", { method: "POST", session: student, body })).json();
  assert.equal(quiz.score, 6);
  assert.equal(quiz.total, 6);
  assert.ok(quiz.results.every(result => result.correct && result.explanation));

  const updated = await (await request("/dashboard", { session: student })).json();
  assert.equal(updated.stats.completedLessons, 4);
  assert.equal(updated.courses[0].bestScore, 100);
  const view = await (await request("/instructor", { session: teacher })).json();
  assert.deepEqual(view.summary, { students: 1, courses: 4, completions: 4, attempts: 2, assessmentAttempts: 0 });
  assert.equal(view.courses[0].averageScore, 83);
  assert.equal(view.audit.filter(row => row.action === "Lesson completed").length, 4);
  assert.equal(view.audit.filter(row => row.action === "Quiz submitted").length, 2);
});

test("rejects invalid and missing resources while limiting repeated incorrect sign-ins", async t => {
  const request = fixture(t);
  const session = await signIn(request, learner);
  assert.equal((await request("/courses/absent", { session })).status, 404);
  assert.equal((await request("/lessons/999/complete", { method: "POST", session })).status, 404);
  for (let i = 0; i < 8; i++) {
    assert.equal((await request("/login", { method: "POST", body: { ...learner, password: "wrong" } })).status, 401);
  }
  assert.equal((await request("/login", { method: "POST", body: learner })).status, 429);
});

test("library topics link to real lessons and all four courses have distinct original materials", async t => {
  const request = fixture(t);
  assert.equal((await request("/library")).status, 401);
  const session = await signIn(request, learner);
  const { materials, topics } = await (await request("/library", { session })).json();
  assert.equal(materials.length, 12);
  assert.equal(topics.length, 24);
  assert.equal(new Set(materials.map(material => material.id)).size, 12);
  for (const course of curriculum) {
    const detail = await (await request("/courses/" + course.slug, { session })).json();
    assert.equal(materials.filter(material => material.courseSlug === course.slug).length, 3);
    assert.deepEqual(topics.filter(topic => topic.courseSlug === course.slug).map(topic => topic.lessonId),
      detail.lessons.map(lesson => lesson.id));
  }
});

test("timed attempts reuse a single active row, preserve draft, grade on server, and audit only once", async t => {
  const db = sqlite(":memory:");
  const request = fixture(t, db);
  const session = await signIn(request, learner);
  const teacher = await signIn(request, instructor);
  const { assessments } = await (await request("/assessments", { session })).json();
  assert.equal(assessments.length, 4);
  assert.ok(assessments.every(item => item.questionCount === 6 && item.durationMinutes === 12 && item.latestStatus === null));
  const start = "/assessments/dp-900/start";
  assert.equal((await request(start, { method: "POST", session: teacher })).status, 403);
  assert.equal((await request(start, { method: "POST", session, csrf: "bad" })).status, 403);
  assert.equal((await request(start, { method: "POST", session, requestOrigin: "https://external.test" })).status, 403);
  const starts = await Promise.all(Array.from({ length: 3 }, () => request(start, { method: "POST", session })));
  assert.ok(starts.every(response => response.status === 200));
  const snapshots = await Promise.all(starts.map(response => response.json()));
  const [{ attempt, questions, answers }] = snapshots;
  assert.ok(snapshots.every(snapshot => snapshot.attempt.id === attempt.id));
  assert.equal(Date.parse(attempt.expiresAt) - Date.parse(attempt.startedAt), 12 * 60000);
  assert.deepEqual(answers, []);
  assert.deepEqual(Object.keys(questions[0]), ["id", "prompt", "options"]);
  const path = "/assessments/attempts/" + attempt.id;
  await db.prepare(`INSERT INTO users (email, name, role, password_salt, password_hash)
    SELECT 'other@studysphere.test', 'Other', 'student', password_salt, password_hash FROM users WHERE id = 1`).bind().run();
  const other = await signIn(request, { ...learner, email: "other@studysphere.test" });
  assert.equal((await request(path, { session: other })).status, 404);
  assert.equal((await request(path + "/submit", { method: "POST", session: other, body: { answers: [] } })).status, 404);
  const first = { questionId: questions[0].id, optionIndex: extensions["dp-900"].assessment.questions[0].answer };
  assert.equal((await request(path + "/draft", { method: "POST", session, body: { answers: [first, first] } })).status, 400);
  assert.equal((await request(path + "/draft", { method: "POST", session, body: { answers: [first] } })).status, 200);
  const resumed = await signIn(request, learner);
  assert.deepEqual((await (await request(path, { session: resumed })).json()).answers, [first]);
  const submissions = await Promise.all([
    request(path + "/submit", { method: "POST", session: resumed, body: { answers: [first] } }),
    request(path + "/submit", { method: "POST", session: resumed, body: { answers: [first] } }),
  ]);
  assert.ok(submissions.every(response => response.status === 200));
  const [result, replay] = await Promise.all(submissions.map(response => response.json()));
  assert.deepEqual(result, replay);
  assert.equal(result.score, 1);
  assert.equal(result.total, 6);
  assert.equal(result.percentage, 17);
  assert.equal(result.passed, false);
  assert.equal(result.results[0].correct, true);
  const completed = await (await request(path, { session: resumed })).json();
  assert.equal(completed.attempt.status, "submitted");
  assert.deepEqual(completed.result, result);
  const report = await (await request("/instructor", { session: teacher })).json();
  assert.equal(report.summary.assessmentAttempts, 1);
  assert.equal(report.courses[0].assessed, 1);
  assert.equal(report.courses[0].assessmentAverage, 17);
  assert.equal(report.audit.filter(event => event.action === "Assessment submitted").length, 1);
});

test("a server-expired attempt rejects drafts and submissions and can be retaken", async t => {
  const db = sqlite(":memory:");
  const request = fixture(t, db);
  const session = await signIn(request, learner);
  const start = "/assessments/system-design/start";
  const { attempt } = await (await request(start, { method: "POST", session })).json();
  const path = "/assessments/attempts/" + attempt.id;
  await db.prepare("UPDATE assessment_attempts SET started_at = ?, expires_at = ? WHERE id = ?")
    .bind("2026-01-01T00:00:00.000Z", "2026-01-01T00:12:00.000Z", attempt.id).run();
  assert.equal((await (await request(path, { session })).json()).attempt.status, "expired");
  for (const action of ["/draft", "/submit"]) {
    assert.equal((await request(path + action, { method: "POST", session, body: { answers: [] } })).status, 409);
  }
  const retry = await (await request(start, { method: "POST", session })).json();
  assert.notEqual(retry.attempt.id, attempt.id);
  assert.equal(retry.attempt.status, "active");
  const { assessments } = await (await request("/assessments", { session })).json();
  assert.equal(assessments.find(item => item.id === "system-design").latestAttemptId, retry.attempt.id);
});

test("applies the new schema to the original database without losing progress or quiz history", async t => {
  const folder = mkdtempSync(join(tmpdir(), "study-sphere-legacy-"));
  const location = join(folder, "study-sphere.sqlite");
  const oldDb = new DatabaseSync(location);
  oldDb.exec(readFileSync(new URL("../migrations/0001_initial.sql", import.meta.url), "utf8"));
  oldDb.exec(`
    INSERT INTO users VALUES (99, 'earlier@studysphere.test', 'Earlier student', 'student', 's', 'h');
    INSERT INTO courses VALUES (1, 'dp-900', 'Earlier title', 'DP-900', 'Earlier course');
    INSERT INTO lessons VALUES (101, 1, 1, 'Earlier lesson', 'Earlier content');
    INSERT INTO lesson_progress VALUES (99, 101, '2026-11-20T00:00:00.000Z');
    INSERT INTO quiz_attempts (user_id, course_id, score, total, created_at)
    VALUES (99, 1, 1, 3, '2026-11-20T00:00:00.000Z');`);
  oldDb.close();
  const newDb = sqlite(location);
  t.after(() => { newDb.close(); rmSync(folder, { recursive: true, force: true }); });
  assert.equal((await newDb.prepare("PRAGMA user_version").bind().first()).user_version, 7);
  assert.equal((await newDb.prepare("SELECT COUNT(*) AS n FROM assessment_attempts").bind().first()).n, 0);
  assert.equal((await newDb.prepare("SELECT user_id FROM lesson_progress").bind().first()).user_id, 99);
  assert.equal((await newDb.prepare("SELECT total FROM quiz_attempts").bind().first()).total, 3);
});

test("students can update one private rating and instructors see accurate aggregate feedback", async t => {
  const db = sqlite(":memory:");
  const request = fixture(t, db);
  const student = await signIn(request, learner);
  const teacher = await signIn(request, instructor);
  const review = (body, options = {}) => request("/feedback", { method: "POST", body, session: student, ...options });
  assert.equal((await request("/feedback")).status, 401);
  assert.equal((await review({ rating: 4 }, { session: teacher })).status, 403);
  assert.equal((await review({ rating: 4 }, { csrf: "invalid" })).status, 403);
  assert.equal((await review({ rating: 4 }, { requestOrigin: "https://example.test" })).status, 403);
  assert.deepEqual(await (await request("/feedback", { session: student })).json(), { feedback: null });
  const empty = (await (await request("/instructor", { session: teacher })).json()).feedback;
  assert.equal(empty.count, 0);
  assert.equal(empty.average, null);
  assert.ok(empty.distribution.every(row => row.count === 0));
  for (const body of [{ rating: 0 }, { rating: 5.5 }, { rating: "5" }, { rating: 4, comment: "x".repeat(501) }]) {
    assert.equal((await review(body)).status, 400);
  }
  assert.equal((await review({ rating: 3, comment: "First rating" })).status, 200);
  const updated = await (await review({ rating: 5, comment: "  Useful SQL practice. " })).json();
  assert.equal(updated.feedback.rating, 5);
  assert.equal(updated.feedback.comment, "Useful SQL practice.");
  assert.deepEqual(await (await request("/feedback", { session: student })).json(), updated);

  await db.prepare(`INSERT INTO users (email, name, role, password_salt, password_hash)
    SELECT 'feedback@studysphere.test', 'Other student', 'student', password_salt, password_hash FROM users WHERE id = 1`).bind().run();
  const other = await signIn(request, { ...learner, email: "feedback@studysphere.test" });
  assert.deepEqual(await (await request("/feedback", { session: other })).json(), { feedback: null });
  assert.equal((await review({ rating: 4 }, { session: other })).status, 200);
  assert.equal((await request("/instructor", { session: student })).status, 403);
  const feedback = (await (await request("/instructor", { session: teacher })).json()).feedback;
  assert.equal(feedback.count, 2);
  assert.equal(feedback.average, 4.5);
  assert.deepEqual(feedback.distribution.map(row => row.count), [0, 0, 0, 1, 1]);
  assert.ok(feedback.recent.some(item => item.comment === "Useful SQL practice." && !item.userId));
});

test("students complete interdisciplinary missions and their results are private and audited", async t => {
  const db = sqlite(":memory:");
  const request = fixture(t, db);
  const student = await signIn(request, learner);
  const teacher = await signIn(request, instructor);
  const { missions: catalog } = await (await request("/missions", { session: student })).json();
  assert.equal(catalog.length, 3);
  const { slug } = catalog[0];
  assert.equal(catalog[0].attemptCount, 0);
  const route = "/missions/" + slug;
  const mission = await (await request(route, { session: student })).json();
  assert.equal(new Set(mission.steps.map(step => step.subject)).size, 4);
  assert.ok(mission.steps.every(step => !Object.hasOwn(step, "answer") && !Object.hasOwn(step, "explanation")));
  const answers = missions[0].steps.map(step => ({ stepId: step.id, optionIndex: step.answer }));
  const submit = (body, session = student) => request(route + "/submit", { method: "POST", body, session });
  assert.equal((await submit({ answers }, teacher)).status, 403);
  assert.equal((await submit({ answers: answers.slice(0, 2) })).status, 400);
  const result = await (await submit({ answers })).json();
  assert.equal(result.percentage, 100);
  assert.equal(result.score, 4);
  assert.ok(result.results.every(item => item.correct && item.explanation));
  const updated = await (await request(route, { session: student })).json();
  assert.equal(updated.mission.bestScore, 100);
  assert.equal(updated.recentAttempts.length, 1);
  assert.deepEqual((await (await request(route, { session: teacher })).json()).recentAttempts, []);
  const audit = (await (await request("/instructor", { session: teacher })).json()).audit;
  assert.equal(audit.filter(event => event.action === "Mission completed").length, 1);
});

test("study planner persists tasks, suggests the next lesson, and rejects cross-user changes", async t => {
  const db = sqlite(":memory:");
  const request = fixture(t, db);
  const student = await signIn(request, learner);
  const teacher = await signIn(request, instructor);
  const root = "/study-plan";
  assert.equal((await request(root)).status, 401);
  assert.equal((await request(root, { session: teacher })).status, 403);
  const add = (body, csrf = student.token) => request(root, { method: "POST", session: student, body, csrf });
  assert.equal((await add({ title: "Review joins", dueDate: "2027-02-29" })).status, 400);
  assert.equal((await add({ title: "Review joins", courseSlug: "unknown" })).status, 400);
  assert.equal((await add({ title: "Review joins" }, "invalid")).status, 403);
  const initial = await (await request(root, { session: student })).json();
  assert.equal(initial.courses.length, 4);
  const next = initial.suggestions.find(suggestion => suggestion.courseSlug === "dp-900");
  assert.equal(next.lessonId, 103);
  await request("/lessons/103/complete", { method: "POST", session: student });
  const afterLesson = await (await request(root, { session: student })).json();
  assert.equal(afterLesson.suggestions.find(suggestion => suggestion.courseSlug === "dp-900").lessonId, 104);
  const created = await add({ title: " Review joins ", courseSlug: "dbms", dueDate: "2028-02-29" });
  assert.equal(created.status, 201);
  const { task } = await created.json();
  assert.equal(task.title, "Review joins");
  assert.equal(task.courseSlug, "dbms");
  assert.equal(task.dueDate, "2028-02-29");
  assert.equal(task.completed, false);
  await db.prepare(`INSERT INTO users (email, name, role, password_salt, password_hash)
    SELECT 'planner@studysphere.test', 'Other student', 'student', password_salt, password_hash FROM users WHERE id = 1`).bind().run();
  const other = await signIn(request, { ...learner, email: "planner@studysphere.test" });
  const path = root + "/" + task.id;
  assert.equal((await request(path, { method: "POST", session: other, body: { completed: true } })).status, 404);
  assert.equal((await request(path + "/delete", { method: "POST", session: other })).status, 404);
  const setCompleted = completed => request(path, { method: "POST", session: student, body: { completed } });
  const done = await (await setCompleted(true)).json();
  assert.equal(done.task.completed, true);
  const persisted = await (await request(root, { session: student })).json();
  assert.equal(persisted.tasks[0].completedAt, done.task.completedAt);
  assert.equal((await (await setCompleted(false)).json()).task.completed, false);
  assert.equal((await request(path + "/delete", { method: "POST", session: student })).status, 200);
  assert.deepEqual((await (await request(root, { session: student })).json()).tasks, []);
});

test("normalization migrates prior quiz options and partially answered assessment drafts", async t => {
  const folder = mkdtempSync(join(tmpdir(), "study-sphere-normalize-"));
  const location = join(folder, "study-sphere.sqlite");
  const oldDb = new DatabaseSync(location);
  for (const file of ["0001_initial.sql", "0002_learning_paths.sql", "0003_feedback.sql"]) {
    oldDb.exec(readFileSync(new URL("../migrations/" + file, import.meta.url), "utf8"));
  }
  oldDb.exec(`
    INSERT INTO users VALUES (99, 'earlier@studysphere.test', 'Earlier student', 'student', 's', 'h');
    INSERT INTO courses VALUES (1, 'dp-900', 'Earlier title', 'DP-900', 'Earlier course');
    INSERT INTO quiz_questions VALUES (101, 1, 1, 'Question', '["First","Second"]', 1, 'Explanation');
    INSERT INTO assessment_attempts (id,user_id,assessment_id,status,started_at,expires_at,answers_json,total)
    VALUES ('saved-demo',99,'dp-900','active','2026-11-20T00:00:00.000Z','2026-11-20T00:12:00.000Z',
      '[{"questionId":1001,"optionIndex":1}]',6);
    PRAGMA user_version = 3;`);
  oldDb.close();
  const db = sqlite(location);
  t.after(() => { db.close(); rmSync(folder, { recursive: true, force: true }); });
  const options = (await db.prepare("SELECT position,label,is_correct FROM quiz_options ORDER BY position").bind().all()).results;
  assert.deepEqual(options.map(o => [o.position, o.label, o.is_correct]), [[0, "First", 0], [1, "Second", 1]]);
  const answer = await db.prepare("SELECT * FROM assessment_answers WHERE attempt_id = ?").bind("saved-demo").first();
  assert.equal(answer.question_id, 1001);
  assert.equal(answer.option_index, 1);
  const view = await db.prepare("SELECT students, completions, attempts, average_score FROM v_course_learning_metrics WHERE course_id = 1").bind().first();
  assert.deepEqual({ ...view }, { students: 0, completions: 0, attempts: 0, average_score: null });
});
