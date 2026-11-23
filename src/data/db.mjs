import { curriculum } from "../content/curriculum.mjs";
import { extensions } from "../content/expansion.mjs";

const demoUsers = [
  [1, "learner@studysphere.test", "Aarav Sharma", "student",
    "372abe25063f7a40fea8339f9a13341e", "96cca7bc31d458907740280cfffdcc70839d06a520526f37fa5779940282fd92"],
  [2, "instructor@studysphere.test", "Meera Patel", "instructor",
    "1f1ff83f21e76761f0adf8af78aa8913", "a95362f2b97756f33e8b080e33a178ed09ef2d8dfca692d0a18a9bbd0480e150"],
];

export function database(binding) {
  const statement = (sql, values) => binding.prepare(sql).bind(...values);
  return {
    dialect: binding.dialect ?? "sqlite",
    first: (sql, ...values) => statement(sql, values).first(),
    async all(sql, ...values) {
      return (await statement(sql, values).all()).results;
    },
    run: (sql, ...values) => statement(sql, values).run(),
    batch: statements => binding.batch(statements.map(([sql, ...values]) => statement(sql, values))),
  };
}

function seedInsert(db, table, columns, values, keyCount = 1) {
  const params = columns.map(() => "?").join(",");
  const fields = columns.join(",");
  if (db.dialect !== "azure") {
    return [`INSERT OR IGNORE INTO ${table} (${fields}) VALUES (${params})`, ...values];
  }
  const key = columns.slice(0, keyCount).map(column => column + " = ?").join(" AND ");
  return [
    `INSERT INTO ${table} (${fields}) SELECT ${params}
      WHERE NOT EXISTS (SELECT 1 FROM ${table} WITH (UPDLOCK, HOLDLOCK) WHERE ${key})`,
    ...values, ...values.slice(0, keyCount),
  ];
}

function quizSeedStatements(db, courseId, position, question) {
  const id = courseId * 100 + position;
  return [
    seedInsert(db, "quiz_questions", ["id", "course_id", "position", "prompt", "explanation"],
      [id, courseId, position, question.prompt, question.explanation]),
    ...question.options.map((label, index) => seedInsert(db, "quiz_options",
      ["question_id", "position", "label", "is_correct"], [id, index, label, Number(index === question.answer)], 2)),
  ];
}

export async function seed(db) {
  // This row is part of the same atomic batch as the entire starter dataset.
  if (await db.first("SELECT id FROM users WHERE id = ?", demoUsers[0][0])) return;
  const commands = demoUsers.map(user => seedInsert(db, "users",
    ["id", "email", "name", "role", "password_salt", "password_hash"], user));

  curriculum.forEach((course, index) => {
    const id = index + 1;
    commands.push(seedInsert(db, "courses", ["id", "slug", "title", "subject", "description"],
      [id, course.slug, course.title, course.subject, course.description]));
    course.lessons.forEach((lesson, position) => commands.push(seedInsert(db, "lessons",
      ["id", "course_id", "position", "title", "content"],
      [id * 100 + position + 1, id, position + 1, lesson.title, lesson.content])));
    course.quiz.forEach((question, offset) => commands.push(...quizSeedStatements(db, id, offset + 1, question)));
  });

  const yesterday = new Date(Date.now() - 86400000).toISOString();
  if (db.dialect === "azure") {
    commands.push([
      `INSERT INTO lesson_progress (user_id, lesson_id, completed_at)
        SELECT 1, l.id, ? FROM lessons l
        WHERE l.id IN (101,102,201) AND NOT EXISTS (
          SELECT 1 FROM lesson_progress p WITH (UPDLOCK, HOLDLOCK) WHERE p.user_id = 1 AND p.lesson_id = l.id
        )`, yesterday,
    ], [
      `INSERT INTO quiz_attempts (user_id, course_id, score, total, created_at)
        SELECT 1,1,2,3,? WHERE NOT EXISTS (
          SELECT 1 FROM quiz_attempts WITH (UPDLOCK, HOLDLOCK) WHERE user_id = 1 AND course_id = 1
        )`, yesterday,
    ]);
  } else {
    commands.push([
      "INSERT OR IGNORE INTO lesson_progress (user_id,lesson_id,completed_at) SELECT 1,id,? FROM lessons WHERE id IN (101,102,201)",
      yesterday,
    ], [
      "INSERT OR IGNORE INTO quiz_attempts (id,user_id,course_id,score,total,created_at) VALUES (1,1,1,2,3,?)",
      yesterday,
    ]);
  }
  await db.batch(commands);
}


export async function seedExpansion(db) {
  const release = "learning-paths-2026-11";
  if (await db.first("SELECT name FROM content_releases WHERE name = ?", release)) return;
  const commands = [];
  curriculum.forEach((course, index) => {
    const id = index + 1;
    const { lessons, practice } = extensions[course.slug];
    lessons.forEach((lesson, offset) => {
      const position = course.lessons.length + offset + 1;
      commands.push(seedInsert(db, "lessons", ["id", "course_id", "position", "title", "content"],
        [id * 100 + position, id, position, lesson.title, lesson.content]));
    });
    practice.forEach((question, offset) => {
      const position = course.quiz.length + offset + 1;
      commands.push(...quizSeedStatements(db, id, position, question));
    });
  });
  commands.push(seedInsert(db, "content_releases", ["name", "applied_at"], [release, new Date().toISOString()]));
  await db.batch(commands);
}
