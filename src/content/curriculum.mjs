export const curriculum = [
  {
    slug: 'dp-900',
    title: 'Azure Data Fundamentals',
    subject: 'DP-900',
    description: 'Classify learning data, match workloads to Azure services, and turn quiz results into useful metrics.',
    lessons: [
      {
        title: 'Data types and workloads',
        content: `A student record has a predictable structure: a name, an email, and a role. It fits a relational table. A JSON event can carry optional fields and is an example of semi-structured data. A lecture video is an example of unstructured data.

Saving one lesson completion is a transactional operation. Calculating the average quiz score across a course is an analytical operation. Study Sphere demonstrates both workloads using the same demo database. At higher volumes, a separate analytical copy can reduce the impact of reporting on day-to-day activity.`,
      },
      {
        title: 'Match data to Azure services',
        content: `Study Sphere's demo uses SQLite. In the proposed Azure deployment, Azure SQL Database would store related records such as users, lessons, completions, and quiz attempts. It is a managed relational database with the SQL Server engine. Moving the demo would require adapting the schema and database queries to Azure SQL.

Azure Blob Storage would hold large objects such as lecture videos and PDF notes. The application database could store the object identifier alongside the lesson. Azure Cosmos DB can serve flexible document models, but the learning records in this project benefit from relational constraints and joins.`,
      },
      {
        title: 'Measure engagement with aggregates',
        content: `The instructor view summarises activity across courses. A completion count tells an instructor how many lesson completions were recorded. A distinct learner count shows how many different students participated, depending on how participation is defined. Multiple attempts by one student increase the attempt count.

An average quiz score must state its denominator. An average over all attempts can weight students who retry more heavily. A report using each learner's latest or best score answers a different question. This choice is part of designing a useful and honest metric.`,
      },
    ],
    quiz: [
      {
        prompt: 'Which proposed Azure service should store quiz attempts that reference students and courses?',
        options: ['Azure Blob Storage', 'Azure SQL Database', 'Azure Key Vault', 'Azure Monitor'],
        answer: 1,
        explanation: 'Azure SQL Database supports tables, foreign keys, and joins for related quiz, student, and course records.',
      },
      {
        prompt: 'Which operation is primarily analytical?',
        options: ['Signing in a student', 'Saving a lesson completion', 'Recording a quiz attempt', 'Calculating each course’s average score for the semester'],
        answer: 3,
        explanation: 'A semester report aggregates records across many attempts to reveal a pattern. The individual writes are transactional.',
      },
      {
        prompt: 'Where should the proposed Azure design store large lesson videos?',
        options: ['Azure Blob Storage', 'An index in Azure SQL Database', 'Azure Key Vault', 'Azure Monitor logs'],
        answer: 0,
        explanation: 'Blob Storage is designed for object data such as videos and documents. A lesson record can reference the stored object.',
      },
    ],
  },
  {
    slug: 'cloud-security',
    title: 'Cloud Security Essentials',
    subject: 'Cloud Security',
    description: 'Follow a secure sign-in, protect state changes, and design access for students and instructors.',
    lessons: [
      {
        title: 'Authentication and sessions',
        content: `Authentication establishes who is making a request. The server verifies a password using a stored salted hash. A unique salt and a deliberately expensive password hash reduce the value of stolen password hashes and increase the cost of guessing passwords offline.

After successful sign-in, the browser sends a session cookie on later requests. HttpOnly limits script access to that cookie. Secure instructs the browser to send it over HTTPS. Expiration and sign-out limit the lifetime of a session. HTTPS protects account and session data in transit.`,
      },
      {
        title: 'Role checks and request protection',
        content: `Authorization decides what an authenticated user is permitted to do. A learner should update their own progress, whereas an instructor can view class-level reports. The API must enforce the role and identify the learner from the session. Hiding an instructor link is a navigation choice, so the endpoint still needs an authorization check.

A CSRF token helps the API verify that a signed-in state-changing request came from the application. This matters because browsers may attach session cookies automatically. The client includes the session's token in a request header and the server compares it against the expected token.`,
      },
      {
        title: 'Secrets, access, and audit trails',
        content: `In the proposed Azure design, a managed identity gives the web application a service identity. The application should receive the minimum grants it needs for Azure SQL Database and Blob Storage. Azure Key Vault can store runtime secrets that the application still needs to access.

Application audit events can capture who performed an action, what happened, and when it happened. Passwords, session tokens, and secret values should stay out of logs. Azure Monitor can collect operational telemetry such as error rates and response times. Retention and access policies should apply to logs as well as application data.`,
      },
    ],
    quiz: [
      {
        prompt: 'What should decide whether a signed-in learner can read an instructor report?',
        options: ['Whether the web page shows an instructor link', 'The role sent in the report request body', 'The role verified by the instructor API', 'Whether the request has a valid session of any role'],
        answer: 2,
        explanation: 'The API is the enforcement point. It must look up the authenticated user and verify the instructor role before returning data.',
      },
      {
        prompt: 'Which control helps verify that a signed-in lesson-completion request came from Study Sphere?',
        options: ['A CSRF token verified by the API', 'A parameterized database query', 'A salted password hash', 'A role check by itself'],
        answer: 0,
        explanation: 'A session-bound CSRF token in the request lets the API verify something beyond the automatically attached cookie.',
      },
      {
        prompt: 'Which details belong in an application audit event for a completed lesson?',
        options: ['Actor, lesson action, and full session token', 'Actor, lesson action, and timestamp', 'Request body and cookie values only', 'Database connection name and response size only'],
        answer: 1,
        explanation: 'An audit event should identify the actor, action, and time. Keep password and session secrets out of the audit trail.',
      },
    ],
  },
  {
    slug: 'system-design',
    title: 'System Design for Learning Platforms',
    subject: 'System Design',
    description: 'Trace requests through the application and understand its boundaries, retries, and scaling path.',
    lessons: [
      {
        title: 'Requirements and system boundaries',
        content: `Study Sphere lets students browse courses, complete lessons, answer quizzes, and review their progress. Instructors need summary reports and audit activity. Those are functional requirements. Access control, reliable progress tracking, and responsive pages are quality requirements.

The browser renders the interface and sends HTTP requests. The server authenticates requests, checks permissions, applies application rules, and queries the database. The relational database persists records and enforces data constraints. These boundaries make each part of the system's responsibility clear.`,
      },
      {
        title: 'Follow a quiz submission',
        content: `The browser displays questions and options from the API. On submit, it sends the chosen option for each question. The server checks the session, validates the submission, compares choices with its answer key, and records the result. The response contains the computed score and feedback.

The server owns scoring because client input can be changed before it reaches the API. Saving lesson progress also needs a clear retry rule. A uniqueness constraint on student and lesson prevents a repeated completion from creating a duplicate and inflating a report.`,
      },
      {
        title: 'Move from a prototype to managed services',
        content: `The demo combines the web server and API and keeps its database local. That makes it simple to run and demonstrate. In the proposed Azure design, App Service hosts the application, Azure SQL Database holds durable records, Blob Storage serves lesson files, and Azure Monitor tracks operational health.

If the app grows to multiple server instances, each instance needs a shared way to verify sessions. Keep shared data in durable services and monitor request latency and error rates before selecting scaling changes. This preserves the same student workflow as capacity grows.`,
      },
    ],
    quiz: [
      {
        prompt: 'Where should an authoritative quiz score be calculated?',
        options: ['In the browser, using an answer key downloaded with the questions', 'In the API, using a total supplied by the browser', 'In the reporting view, using the learner’s displayed grade', 'In the API, using the server-side answer key'],
        answer: 3,
        explanation: 'The API validates answers and computes the grade against the authoritative key before saving the result.',
      },
      {
        prompt: 'What should happen if the same lesson completion is submitted twice?',
        options: ['Create another completion with a later timestamp', 'Keep one completion for the student and lesson', 'Replace completion with a separate attempt on every retry', 'Store a second completion and count both in course progress'],
        answer: 1,
        explanation: 'Representing completion once keeps progress and reports accurate even if the client retries a request.',
      },
      {
        prompt: 'Which change supports reliable authentication when requests reach different web instances?',
        options: ['Store each session only in the first instance’s private memory', 'Share a session-verification mechanism across the instances', 'Give each instance a different signing key with no shared verification', 'Copy each instance’s session cache once at startup'],
        answer: 1,
        explanation: 'The selected instance must be able to verify a legitimate session independently of which instance created it.',
      },
    ],
  },
  {
    slug: 'dbms',
    title: 'Relational Database Design',
    subject: 'DBMS',
    description: 'Model courses, learners, progress, and results with SQL relationships and constraints.',
    lessons: [
      {
        title: 'Keys and learning relationships',
        content: `A primary key identifies one row in a table. A lesson refers to its course through a foreign key. This creates a one-to-many relationship: one course can have several lessons, and each lesson belongs to one course.

Students can complete several lessons, and a lesson can be completed by several students. A completion table stores the student and lesson references and can record the time. A unique student-and-lesson pair ensures that each learner receives credit for a lesson once.`,
      },
      {
        title: 'Normalization, joins, and aggregation',
        content: `Normalization separates facts about different entities. A course title belongs in the course table. A lesson references that course using its key. Keeping the title on the course row reduces repeated storage and avoids changing the same title in multiple places.

A join connects attempts with their courses. Grouping the joined rows by course enables counts and averages. A left join from courses can preserve courses with zero attempts. Counting a non-null attempt ID gives zero for such courses. An average based on no attempts is undefined and can be displayed as a dash.`,
      },
      {
        title: 'Transactions and safe queries',
        content: `A transaction groups related database changes into one unit of work. For a workflow that records a quiz attempt together with its answers, a transaction can save all the rows together or roll them back together. This prevents an incomplete record from being treated as a finished submission.

Parameterized SQL keeps values separate from the structure of the query. The API should bind values such as a student ID or course slug when querying the database. Indexes can improve common lookups, such as finding a learner's recent attempts. Each index also adds storage and write overhead.`,
      },
    ],
    quiz: [
      {
        prompt: 'Which constraint prevents duplicate completions for the same learner and lesson?',
        options: ['A unique constraint on the learner and lesson pair', 'A foreign key to the lesson', 'A unique completion ID by itself', 'A non-unique index on the learner and lesson pair'],
        answer: 0,
        explanation: 'A composite uniqueness constraint applies to the combination. Either learner or lesson can appear in other unique pairs.',
      },
      {
        prompt: 'Which SQL operation keeps courses in a report even when they have zero attempts?',
        options: ['An inner join from courses to attempts', 'A left join from courses to attempts', 'An inner join from attempts to courses', 'Grouping the attempts table without joining courses'],
        answer: 1,
        explanation: 'A left join preserves each course and uses nulls for the missing attempt columns. Counting a non-null attempt ID gives zero.',
      },
      {
        prompt: 'What protects consistency when an operation must insert a quiz attempt and several answer rows together?',
        options: ['Independent commits for each row', 'An index on the student display name', 'A database transaction', 'A primary key on the attempt table alone'],
        answer: 2,
        explanation: 'A transaction can commit all related writes together or roll the group back if one write fails.',
      },
    ],
  },
];
