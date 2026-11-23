# Study Sphere design

Study Sphere is a solo full-stack college project. Students can find course material, see what they have completed and receive assessment feedback. Instructors can review learning outcomes and activity without relying on separate spreadsheets.

## Three core workflows

| Workflow | Functional requirement | Acceptance check |
| --- | --- | --- |
| Discover and read materials | Search the Resource Library, open a guide or example, and follow a related lesson. | A matching result opens the expected resource or lesson. |
| Record lesson progress | The student marks a lesson complete. The dashboard shows the count for the signed-in student. | Refresh the dashboard and retry the completion. The count increases once. |
| Take a timed assessment | Start a subject assessment, save and resume a draft, and submit for server grading. Instructor access exposes aggregate outcomes and the activity log. | Resume the same draft, submit before expiry, and verify the result and a single activity entry. |

Practice Labs and cross-subject missions apply what students learn. A Learning Mission combines a campus scenario with questions about data, access, system behavior and database design. For example, **The 9 AM Quiz Rush** applies database constraints, request protection and capacity estimates together. The server grades and records each attempt. The Study Planner stores personal tasks, with an optional course and due date, and suggests the next unfinished lesson in each course.

## Subject integration

| Subject | Project evidence |
| --- | --- |
| DP-900 | The application writes learning events and reads aggregate analytics. The Resource Library and missions cover data classification and Azure service selection. |
| Cloud Security | Authentication, role and ownership checks, request validation, protected sessions and an instructor activity log. |
| System Design | Browser, API and database layers. The assessment deadline and progression are explicit server-side state transitions. |
| DBMS | Related tables, composite keys, normalized quiz options and timed answers, constraints, indexes, transactions, audit triggers, joins and a view. |

## Nonfunctional requirements

- **Consistency.** Use foreign keys, constrained attempt states and transactions. Save drafts so a browser refresh can restore them. Prevent duplicate lesson completions and duplicate audit entries on assessment retries.
- **Isolation.** Determine role and record owner from the authenticated session. Use sample accounts and fictional learning data for the demonstration.
- **Usability.** Support the complete browser workflow at desktop and mobile widths. Display saved, expired and submitted states and actionable errors.
- **Local reproducibility.** Run on Node.js with its built-in SQLite and persist data between restarts. Maintain migrations and a repeatable test suite.

## Architecture

```mermaid
flowchart LR
    B["Student or instructor browser"]
    A["Node.js application and REST API"]
    C["Application catalog<br/>Lessons, resources and missions"]
    D[("SQLite or Azure SQL")]
    R["Role-protected instructor reporting"]
    B -->|"Same-origin HTTP requests and JSON"| A
    A -->|"Read definitions"| C
    A -->|"Bound SQL and transactions"| D
    D -->|"SQL view and aggregate queries"| R
    R --> A
```

The browser renders the UI and sends the chosen answers. The API verifies identity, role, ownership and the deadline, then grades the attempt. A database trigger records an audit event when the attempt is submitted. The instructor route reads `v_course_learning_metrics` for participation, lesson completions and practice quiz scores. A separate aggregate reads submitted timed outcomes.

The Node server defaults to its built-in SQLite adapter. In Azure SQL mode it connects to a remote relational database over TLS. Both providers share the same routes and validation, with provider-specific SQL for transactions and reporting.

## Data model

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : owns
    USERS ||--o{ LESSON_PROGRESS : completes
    USERS ||--o{ QUIZ_ATTEMPTS : submits
    USERS ||--o{ ASSESSMENT_ATTEMPTS : takes
    USERS ||--o{ MISSION_ATTEMPTS : completes
    USERS ||--o{ STUDY_TASKS : owns
    USERS |o--o{ AUDIT_EVENTS : acts
    USERS ||--o| FEEDBACK_REVIEWS : writes
    COURSES ||--o{ LESSONS : includes
    COURSES ||--o{ QUIZ_QUESTIONS : includes
    QUIZ_QUESTIONS ||--o{ QUIZ_OPTIONS : offers
    COURSES ||--o{ QUIZ_ATTEMPTS : receives
    COURSES ||--o{ ASSESSMENT_ATTEMPTS : identifies
    ASSESSMENT_ATTEMPTS ||--o{ ASSESSMENT_ANSWERS : stores
    COURSES |o--o{ STUDY_TASKS : classifies
    LESSONS ||--o{ LESSON_PROGRESS : receives
```

`users.id` and `courses.id` are primary keys. A timed attempt references the unique course slug through `assessment_id`. The completion key is `(user_id, lesson_id)`. Timed attempts have active, submitted and expired states, with a partial unique index allowing one active attempt per student and subject. SQLite checks attempt timestamps and score ranges. Formative quiz choices use separate `quiz_options` rows keyed by question and position. Timed selections use `assessment_answers` keyed by attempt and question. The API validates timed question IDs against the application catalog. A submitted attempt keeps its grade and explanations as an immutable `result_json` snapshot. A mission attempt references the student and records a catalog slug, score, question count and timestamp. Its insert trigger adds a mission activity record. Each study task references its student and may reference a course. An index supports task lookup by owner, completion status and due date.

The application separates shared HTTP and cryptography code in `src/core/`, learning definitions in `src/content/`, persistence in `src/data/` and learning workflows in `src/features/`. Both providers have equivalent table relationships, audit triggers and a learning metrics view. [SQLite migrations](../migrations) · [Azure SQL schema](../database/azure/001-schema.sql) · [SQLite reporting queries](../database/queries.sql)

## API map

| Area | Representative routes |
| --- | --- |
| Identity | `GET /api/session`, `POST /api/login`, `POST /api/logout` |
| Library | `GET /api/library`, `GET /api/courses/:slug` |
| Progress and practice | `GET /api/dashboard`, `POST /api/lessons/:id/complete`, `POST /api/courses/:slug/quiz` |
| Timed assessment | `GET /api/assessments`, `POST /api/assessments/:id/start`, `GET /api/assessments/attempts/:id`, `POST /api/assessments/attempts/:id/draft`, `POST /api/assessments/attempts/:id/submit` |
| Learning Missions | `GET /api/missions`, `GET /api/missions/:slug`, `POST /api/missions/:slug/submit` as a student |
| Study Planner | Student-only `GET /api/study-plan`, `POST /api/study-plan`, `POST /api/study-plan/:id` and `POST /api/study-plan/:id/delete` |
| Instructor | `GET /api/instructor` |
| Student feedback | `GET /api/feedback`, `POST /api/feedback` |

## Azure SQL connection

Use Azure SQL mode to connect the local application to an Azure SQL database with Microsoft Entra authentication. The initializer creates the schema and seeds demo data. A full cloud release can host the application in App Service and store study documents in private Blob Storage. [Azure SQL setup](azure-sql.md) · [Security and data classification](security.md)
