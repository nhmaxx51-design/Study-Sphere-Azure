# Study Sphere

Study Sphere is a solo full-stack learning project spanning DP-900, Cloud Security, System Design, and DBMS. The local edition includes learning paths, a searchable Resource Library, saved progress, graded quizzes, timed assessments, integrated missions, a study planner, interactive labs, Coding Studio, and Instructor reports.

## Run locally

Install **Node.js 22.15 or newer**, open the project folder in a terminal, and run:

```bash
npm start
```

In VS Code PowerShell, use `npm.cmd start`.

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The Node server uses built-in SQLite. It applies migrations on startup, creates `data/study-sphere.sqlite`, and seeds fictional learner accounts and material on first sign-in. No external database service or npm package install is needed.

Use the demo buttons on the sign-in page or enter these sample credentials:

| Role | Demo email | Demo password |
| --- | --- | --- |
| Student | learner@studysphere.test | Sphere-Learn-2026 |
| Instructor | instructor@studysphere.test | Sphere-Teach-2026 |

`STUDY_SPHERE_DB` can point to a different SQLite file. To use an alternate local port, run `npm start -- --port 3100`. The default host is loopback.

## Connect to Azure SQL

Use the [Azure SQL PowerShell guide](docs/azure-sql.md) to create an eligible free-limit database, authenticate with Microsoft Entra through Azure CLI, and initialize the T-SQL schema. The app selects Azure SQL when `STUDY_SPHERE_DB_PROVIDER=azure` is set in the terminal.

## Demo the three core workflows

1. Sign in as Student and find a topic in the Resource Library. Open its linked lesson.
2. Mark a lesson complete and reopen My Progress to see the recorded state.
3. Start a timed assessment, answer a question, leave and resume, then submit. Sign in as Instructor to view updated results and audit activity.

A **Learning Mission** asks you to solve one campus scenario through all four subjects. The server scores each decision and saves the attempt. **Study Planner** offers unfinished lesson suggestions and lets you save, complete, and reopen your own tasks. **Coding Studio** supports JavaScript, a Python 3 learning subset, SQLite, and scriptless HTML/CSS previews in the browser.

## Project structure

| Folder | Contents |
| --- | --- |
| `src/core/` | HTTP errors, security response policy, cryptography and content types |
| `src/data/` | SQLite and Azure SQL adapters, transactions and fictional demo seed |
| `src/content/` | Course lessons, resources and assessment definitions |
| `src/features/` | Learning, assessments, missions, planner and feedback domain logic |
| `src/public/` | Browser screens, styles, assets, install helper and isolated Coding Studio |
| `migrations/` | Versioned SQLite schema, constraints, indexes, audit triggers and analytics view |
| `database/` | Azure SQL schema and read-only SQLite example queries for the DBMS review |
| `docs/` | System design, security model, local verification and Azure SQL setup |
| `tests/` | Automated Node and SQLite integration checks |

`src/server.mjs` is the Node entry point. `src/api.mjs` dispatches authenticated application operations.

## Verify

```bash
npm test
```

See [System design](docs/design.md), [Security and data](docs/security.md), and [DBMS queries](database/queries.sql). The local edition defaults to SQLite and dummy data. The Azure SQL guide connects the local Node app to a database on Azure. The faculty-accessible cloud release and resource screenshots follow that integration. Use funded university credits or a verified free tier for that phase.
