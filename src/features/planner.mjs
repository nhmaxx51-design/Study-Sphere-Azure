import { HttpError } from "../core/http.mjs";

const taskColumns = `
  id, title, due_date AS dueDate, created_at AS createdAt, completed_at AS completedAt,
  (SELECT c.slug FROM courses c WHERE c.id = study_tasks.course_id) AS courseSlug,
  (SELECT c.title FROM courses c WHERE c.id = study_tasks.course_id) AS courseTitle
`;

const azureTaskOutput = `
  INSERTED.id AS id, INSERTED.title AS title, INSERTED.due_date AS dueDate,
  INSERTED.created_at AS createdAt, INSERTED.completed_at AS completedAt, INSERTED.course_id AS courseId
`;

function studyTask(row) {
  if (!row) throw new HttpError(404, "Study task not found.");
  return { ...row, completed: row.completedAt !== null };
}

async function savedStudyTask(db, row) {
  if (!row || db.dialect !== "azure") return studyTask(row);
  const { courseId, ...task } = row;
  const course = courseId == null ? null : await db.first(
    "SELECT slug AS courseSlug, title AS courseTitle FROM courses WHERE id = ?", courseId);
  return studyTask({ ...task, courseSlug: course?.courseSlug ?? null, courseTitle: course?.courseTitle ?? null });
}

function optionalStudyDate(value) {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) {
    throw new HttpError(400, "Choose a valid due date.");
  }
  const date = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, "Choose a valid due date.");
  }
  return value;
}

async function studyTaskCourse(db, slug) {
  if (slug == null || slug === "") return null;
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,64}$/.test(slug)) {
    throw new HttpError(400, "Choose a subject from the list.");
  }
  const course = await db.first("SELECT id FROM courses WHERE slug = ?", slug);
  if (!course) throw new HttpError(400, "Choose a subject from the list.");
  return course.id;
}

export async function getStudyPlan(db, user) {
  const azure = db.dialect === "azure";
  const [tasks, courses, suggestions] = await Promise.all([
    db.all(`
      SELECT ${taskColumns} FROM study_tasks WHERE user_id = ?
      ORDER BY CASE WHEN completed_at IS NULL THEN 0 ELSE 1 END, completed_at DESC,
        CASE WHEN due_date IS NULL THEN 1 ELSE 0 END, due_date, id DESC
    `, user.id),
    db.all("SELECT slug, title, subject FROM courses ORDER BY id"),
    db.all(`
      SELECT c.slug AS courseSlug, c.title AS courseTitle, c.subject,
             l.id AS lessonId, l.title AS lessonTitle
      FROM courses c
      JOIN lessons l ON l.id = (
        SELECT ${azure ? "TOP (1) " : ""}n.id FROM lessons n
        LEFT JOIN lesson_progress p ON p.lesson_id = n.id AND p.user_id = ?
        WHERE n.course_id = c.id AND p.user_id IS NULL
        ORDER BY n.position ${azure ? "" : "LIMIT 1"}
      )
      ORDER BY c.id
    `, user.id),
  ]);
  return { tasks: tasks.map(studyTask), courses, suggestions };
}

export async function addStudyTask(db, user, body, now) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title || Array.from(title).length > 120 || /[\u0000-\u001f\u007f]/u.test(title)) {
    throw new HttpError(400, "Enter a task name of 1 to 120 characters.");
  }
  const date = optionalStudyDate(body.dueDate);
  const courseId = await studyTaskCourse(db, body.courseSlug);
  const azure = db.dialect === "azure";
  const row = await db.first(`
    INSERT INTO study_tasks (user_id, course_id, title, due_date, created_at)
    ${azure ? "OUTPUT " + azureTaskOutput : ""}
    VALUES (?, ?, ?, ?, ?)
    ${azure ? "" : "RETURNING " + taskColumns}
  `, user.id, courseId, title, date, now);
  return { task: await savedStudyTask(db, row) };
}

export async function updateStudyTask(db, user, id, body, now) {
  if (typeof body.completed !== "boolean") throw new HttpError(400, "Choose whether the task is completed.");
  const azure = db.dialect === "azure";
  const row = await db.first(`
    UPDATE study_tasks
    SET completed_at = CASE WHEN ? = 1 THEN COALESCE(completed_at, ?) ELSE NULL END
    ${azure ? "OUTPUT " + azureTaskOutput : ""}
    WHERE id = ? AND user_id = ?
    ${azure ? "" : "RETURNING " + taskColumns}
  `, Number(body.completed), now, id, user.id);
  return { task: await savedStudyTask(db, row) };
}

export async function removeStudyTask(db, user, id) {
  const azure = db.dialect === "azure";
  const row = await db.first(`
    DELETE FROM study_tasks
    ${azure ? "OUTPUT DELETED.id AS id" : ""}
    WHERE id = ? AND user_id = ?
    ${azure ? "" : "RETURNING id"}
  `, id, user.id);
  if (!row) throw new HttpError(404, "Study task not found.");
  return { deleted: true };
}
