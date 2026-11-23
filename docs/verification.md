# Study Sphere local verification

## Automated checks

Use Node.js 22.15 or newer from the project directory.

```bash
npm test
```

All 11 checks passed. The suite uses isolated SQLite databases and fictional accounts. It covers sessions, roles, request checks, progress, assessment drafts and grading, migrations, reporting, mission grading and history, and task ownership in the study planner.

## Browser walkthrough

In shared Chrome, the Student demo opened the dashboard, all three mission cards, and the planner with unfinished lesson suggestions. Coding Studio ran the supplied JavaScript, Python, and SQLite examples and displayed their output.

1. Run `npm start` and open `http://127.0.0.1:3000`. Sign in with the Student demo account in the [README](../README.md).
2. Search the **Resource Library**, open a material and read a related lesson. Mark an incomplete lesson complete. Reload the dashboard and check that the completion persists.
3. Start an **Assessment**, choose an answer and wait for the draft indicator. Leave and resume the attempt. Submit and review the score and explanations.
4. Open **Learning Missions** and answer all steps in a campus scenario. Check that the result appears in your mission history. In **Study Planner**, add a suggested lesson or a personal task, assign an optional due date, and mark it done. Refresh to verify the saved task.
5. Sign out. Sign in with the Instructor demo account and verify the relevant course totals, submitted-assessment metrics and recent activity. Use an assessment or mission activity entry to connect the report to a completed workflow.

## Database checks

After the first sign-in, run the [reporting queries](../database/queries.sql) against the local demo database with the SQLite command-line client if installed.

```bash
sqlite3 -readonly -header -column data/study-sphere.sqlite < database/queries.sql
```

The same queries can be run using the SQLite module included in Node.js.

```bash
node --input-type=module - <<'NODE'
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('data/study-sphere.sqlite', { readOnly: true });
try {
  const queries = readFileSync('database/queries.sql', 'utf8').split(';');
  for (const query of queries.filter(text => text.trim())) {
    console.table(db.prepare(query).all());
  }
} finally {
  db.close();
}
NODE
```

The first result reads the instructor metrics view. The remaining queries illustrate progress, timed outcomes, actor-linked activity, mission attempts and study tasks. Complete the walkthrough to populate the final reports.

All six queries were exercised with an isolated, freshly migrated SQLite database. The API generated a submitted timed assessment, a completed mission and a study task. The corresponding reports showed those rows and the foreign-key check returned zero violations.
