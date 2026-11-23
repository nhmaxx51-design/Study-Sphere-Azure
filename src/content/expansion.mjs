export const extensions = {
  'dp-900': {
    lessons: [
      {
        title: 'Choose a non-relational data service',
        content: `Start with how the application will read and write its data. Azure Blob Storage manages objects, such as an MP4 recording retrieved by its object name. Azure Files provides a managed file share accessed through a file-sharing protocol such as SMB. Azure Table Storage models keyed entities, and each entity is located by a partition key and a row key.

Azure Cosmos DB for NoSQL stores and queries JSON documents. A course activity feed with flexible event fields could use a document model if it needed distribution across regions. Choose a partition key that spreads the workload and supports frequent queries. For instance, a tenant key can suit tenant-scoped queries, but one unusually active tenant can create a hot partition.

Study Sphere's student, lesson, and score records need consistent identifiers and relationships, so the project uses relational tables for those records. A single product can combine relational records, object storage, and a document data store when each solves a distinct access need.`,
      },
      {
        title: 'Compare Azure SQL deployment options',
        content: `Azure SQL Database, Azure SQL Managed Instance, and SQL Server on Azure Virtual Machines share the SQL Server foundation and offer different levels of management. Azure SQL Database provides a managed database suited to a new cloud application. Managed Instance provides a managed instance with broader compatibility for existing SQL Server instance features. A virtual machine gives the team operating-system and database-instance control, with more configuration and maintenance to manage.

For a new Study Sphere deployment with ordinary relational queries, Azure SQL Database is a reasonable candidate. A move from the SQLite-compatible demo would still require translating dialect-specific migrations, choosing an authentication method, and testing constraints and reporting results against representative data.

A database administrator plans access, performance, backup, and recovery. A data engineer builds and operates data pipelines. A data analyst defines metrics and builds reports. One student can demonstrate all three roles by defining table permissions, preparing a clean dataset, and interpreting a quiz report.`,
      },
      {
        title: 'Design a learning analytics pipeline',
        content: `An instructor's weekly progress report can use batch ingestion because the report has a scheduled refresh. A stream suits a dashboard that needs activity within seconds, provided the added operational cost is justified. In either case, define how to detect duplicate events and use a consistent time zone for reporting.

In an extract, transform, load pipeline, data is transformed before it reaches the target. In extract, load, transform, the team lands data first and transforms it in the destination. A data lake commonly holds files at different stages of processing. A data warehouse presents structured data for repeatable analysis. Choose according to the data shape, team skills, and reporting requirements.

A proposed Study Sphere pipeline could publish curated daily attempt counts and score measures. A reporting tool such as Power BI could use a semantic model that defines the course and date relationships and publishes one agreed measure for average score. Check that filters, time boundaries, and counts match the source data before sharing the report.`,
      },
    ],
    practice: [
      {
        prompt: 'An editor needs to mount a shared folder over SMB to update existing course materials. Which Azure service fits that access pattern?',
        options: ['Azure Table Storage', 'Azure Files', 'Azure SQL Database', 'Azure Cosmos DB for NoSQL'],
        answer: 1,
        explanation: 'Azure Files provides managed file shares and supports SMB access for compatible clients.',
      },
      {
        prompt: 'Who is primarily responsible for building and scheduling a pipeline that prepares daily quiz metrics?',
        options: ['Database administrator', 'Dashboard viewer', 'Network administrator', 'Data engineer'],
        answer: 3,
        explanation: 'Data engineers build and operate ingestion and transformation pipelines. Database administrators manage the database platform, while analysts develop and interpret reports.',
      },
      {
        prompt: 'A team loads raw activity into a data warehouse and then cleans it with SQL inside the warehouse. Which pattern does this describe?',
        options: ['Extract, load, transform', 'Extract, transform, load', 'Transactional replication', 'Database normalization'],
        answer: 0,
        explanation: 'The load happens before the transformation, so the warehouse performs the transform stage in an ELT pipeline.',
      },
    ],
    materials: [
      {
        title: 'DP-900 Study Guide',
        type: 'Study guide',
        summary: 'Use the four DP-900 domains to connect data concepts, Azure services, and reporting decisions.',
        content: `Core data concepts. Classify a student record, a JSON activity message, and a lecture file by their structure. Identify each operation as a transactional write or an analytical read. Explain who maintains the database, develops a pipeline, and analyses the result.

Relational data on Azure. Trace the course key through lessons and quiz attempts. Review the differences between Azure SQL Database, Azure SQL Managed Instance, and SQL Server on an Azure VM. Practise mapping new-application, migration, and operating-system control requirements to those choices.

Non-relational data on Azure. Compare Azure Blob Storage for objects, Azure Files for shares, Azure Table Storage for keyed entities, and Cosmos DB for NoSQL for JSON documents. Explain which reads a partition key supports.

Analytics on Azure. Compare batch freshness with streaming freshness, a data lake with a data warehouse, and ETL with ELT. Practise building an instructor measure with a clear denominator, granularity, and date filter.`,
      },
      {
        title: 'Azure Data Service Selection',
        type: 'Cheat sheet',
        summary: 'Match common project requirements to an Azure data service.',
        content: `New application with tables, constraints, and joins → Azure SQL Database. Existing SQL Server application that relies on instance features → evaluate Azure SQL Managed Instance. Need control of operating-system configuration → SQL Server on Azure Virtual Machines.

Video, PDF, backup file, or export object → Azure Blob Storage. Shared directory accessed by a compatible SMB client → Azure Files. Simple keyed entities → Azure Table Storage. Flexible JSON documents with distribution needs → evaluate Azure Cosmos DB for NoSQL.

Scheduled summary → batch ingestion. Continuous signals with a seconds-level freshness requirement → consider streaming. Files retained for flexible downstream processing → data lake. Governed structured data for repeatable queries → data warehouse. Shared visual metrics → Power BI semantic model.

Before deciding, write down the expected reads and writes, data volume, consistency needs, data retention, and who operates the service.`,
      },
      {
        title: 'Calculate a Weekly Quiz Metric',
        type: 'Worked example',
        summary: 'Work from three attempts to two possible class averages and choose the right denominator.',
        content: `Imagine three graded DP-900 attempts in one Monday-to-Sunday reporting window. Asha scores 60% and later 100%. Kabir attempts once and scores 80%. The source contains three attempts and two distinct learners.

The mean across attempts is (60 + 100 + 80) / 3 = 80%. The mean using the most recent attempt per student is (100 + 80) / 2 = 90%. The two calculations answer different questions. The first describes recorded attempts. The second describes current performance among those who attempted the quiz.

Label the measures “Mean attempt score” and “Mean latest score” in the report. Keep the two-person denominator visible for the latest-score measure. Set an explicit week boundary and tally distinct participants before comparing results from two courses.`,
      },
    ],
    assessment: {
      title: 'Azure Data Fundamentals Assessment',
      description: 'Apply data concepts, Azure service selection, and learning analytics to Study Sphere scenarios.',
      durationMinutes: 12,
      questions: [
        {
          prompt: 'A faculty office already uses SQL Server Agent jobs and needs broad SQL Server instance compatibility with a managed service. What should it evaluate first?',
          options: ['Azure SQL Managed Instance', 'Azure SQL Database serverless', 'Azure Table Storage', 'Azure Files'],
          answer: 0,
          explanation: 'Azure SQL Managed Instance provides broader SQL Server instance compatibility and supports SQL Server Agent. Check feature compatibility before migrating.',
        },
        {
          prompt: 'A data engineer receives activity events with common fields and varying JSON properties. How should this source data be classified?',
          options: ['Structured relational rows', 'Unstructured binary data', 'Semi-structured data', 'A dimensional model'],
          answer: 2,
          explanation: 'JSON supplies field names and hierarchy while allowing records to carry different sets of fields. This makes the source semi-structured.',
        },
        {
          prompt: 'An instructor wants an attendance summary every morning for the previous academic day. Which processing plan best matches that requirement?',
          options: ['Trigger a report refresh on every student click', 'Run a batch job after the daily cutoff', 'Refresh only when the semester ends', 'Accumulate all events in the dashboard browser'],
          answer: 1,
          explanation: 'A scheduled batch summarises an agreed reporting window and meets the one-day freshness requirement.',
        },
        {
          prompt: 'Study Sphere keeps a JSON activity feed in a partitioned store. Which candidate key poses the clearest hot-partition risk?',
          options: ['A composite value designed to spread writes from large and small courses', 'A high-cardinality learner identifier when traffic is balanced across learners', 'A tenant-and-bucket value that spreads a large tenant’s activity', 'A single constant value assigned to every event'],
          answer: 3,
          explanation: 'A constant sends all events to one partition-key value and concentrates the write workload.',
        },
        {
          prompt: 'Faculty members need identical “average latest score” results across several Power BI reports. Where should the team define that measure?',
          options: ['In a shared semantic model used by the reports', 'In a separate visual calculation authored independently in each report', 'In the worksheet that tracks the deployment date', 'In the name of each exported data file'],
          answer: 0,
          explanation: 'A shared semantic model centralises the measure and relationships so reports can apply the same calculation.',
        },
        {
          prompt: 'The team wants to diagnose why a course completion count is higher than the number of distinct learners who completed lessons. Which explanation can make both counts correct?',
          options: ['A relational database treats every count as a count of unique students', 'Every learner can have exactly one completion record across the platform', 'A learner can complete several lessons and contribute several completion rows', 'A completion row always replaces the learner’s previous completion row'],
          answer: 2,
          explanation: 'The unit of the first count is a completion. The unit of the second is a person. One learner can complete multiple lessons in the same course.',
        },
      ],
    },
  },
  'cloud-security': {
    lessons: [
      {
        title: 'Shared responsibility and least privilege',
        content: `A cloud service changes which security tasks a team owns. In the proposed Azure deployment, Microsoft operates the infrastructure beneath App Service and Azure SQL Database. Study Sphere's team still secures its application code, chooses access rules, classifies its data, and tests those rules. The team should document the owner of each control so a provider feature and an application check are both assigned and verified.

Study Sphere needs two kinds of authorization. Its API determines what a signed-in learner or instructor can do inside the product. Azure separately determines what the application's service identity can do in Azure. A managed identity for App Service can authenticate to Azure SQL Database and Blob Storage. Grant that identity only the database and storage access the runtime needs. Use a separate, restricted deployment identity for schema changes so routine lesson activity never requires permission to alter tables.

Test permission boundaries with both roles. A learner should be able to complete their own lesson. An instructor should be able to view summaries. The same test set should verify denial when a learner requests an instructor report or either role requests a record outside its authorized scope.`,
      },
      {
        title: 'Protect learning data in transit and at rest',
        content: `Start with the data and its audience. A course title may be intended for all enrolled learners. A student's individual score belongs to that student and any explicitly authorized staff. Audit records may need an even smaller readership. Keep the fields each workflow needs and set a retention period for records such as old sessions and operational logs.

HTTPS uses TLS to protect requests between the browser and the web application. Database connections also need encryption and certificate verification. In the proposed architecture, Transparent Data Encryption in Azure SQL Database protects database files and backups at rest. Azure Storage encrypts stored blobs at rest. Authorization still controls what the application and authenticated users may read. Keep lesson files in private containers and authorize access before issuing a short-lived read grant if that delivery method is required.

Store necessary application secrets in Azure Key Vault and limit which identities can read them. Verify that secrets and personal records stay out of request logs and error messages. A recovery exercise should verify that an authorized team can restore data and still apply the same access rules after restoration.`,
      },
      {
        title: 'Monitor, triage, and recover',
        content: `Operational telemetry measures whether Study Sphere works. Examples include response times, request counts, and the percentage of replies that return server errors. Audit events explain who performed a meaningful action and when. Use aggregate signals for an alert, then consult the smallest relevant set of access-controlled audit records while investigating.

In the proposed deployment, Azure Monitor can collect signals from the application and dependent services. A classroom quiz can legitimately increase traffic. An unusual increase in denied requests to instructor reports deserves a closer look. Compare the time window with scheduled activity, check recent releases, and identify affected accounts or features before drawing a conclusion. Preserve timestamps and request IDs so related observations can be correlated without recording passwords, tokens, or complete request bodies.

For a confirmed incident, contain the affected access, fix the underlying issue, and verify recovery. For example, revoke affected sessions, correct the authorization policy, and confirm that learners and instructors now receive the intended responses. Record the incident timeline and update the relevant access tests.`,
      },
    ],
    practice: [
      {
        prompt: 'Who is responsible for verifying that a Study Sphere learner cannot open instructor reports in the proposed App Service deployment?',
        options: ['The infrastructure provider through host patching', 'The Study Sphere team through its application authorization rules', 'The database backup operator through restore tests', 'The browser through whether it displays an instructor link'],
        answer: 1,
        explanation: 'The application team defines roles and enforces them at API endpoints. Host patching, backup operations, and navigation serve different purposes.',
      },
      {
        prompt: 'Which proposed control protects score data as browser requests and responses cross the network?',
        options: ['Azure SQL Transparent Data Encryption', 'A private Blob Storage container', 'HTTPS with TLS', 'Retention rules for audit records'],
        answer: 2,
        explanation: 'HTTPS encrypts browser-to-application data in transit. Transparent Data Encryption applies to data at rest in database files and backups.',
      },
      {
        prompt: 'What should a lesson-completion audit entry contain for useful investigation with limited data exposure?',
        options: ['An actor identifier, action, timestamp, outcome, and request ID', 'The entire request and its authentication cookie', 'Only the raw response time and number of bytes', 'The learner\'s email, password hash, and every request header'],
        answer: 0,
        explanation: 'A concise event records enough context to identify and correlate the action. Session secrets, password hashes, and full request payloads are unnecessary.',
      },
    ],
    materials: [
      {
        title: 'Access review for students, instructors, and services',
        type: 'Study guide',
        summary: 'Build a permission matrix and use it to review both application roles and Azure service access.',
        content: `Start a matrix with four columns: identity, resource, allowed action, and expected denial. List Student, Instructor, App Service managed identity, and Deployment identity. The first two identities describe users of Study Sphere. The last two describe workloads with access to Azure resources in the proposed architecture.

Fill a row for each necessary action. Student → own lesson progress → read and update. Instructor → course summaries → read. App Service identity → course and progress records → required application queries. Deployment identity → schema → apply approved migrations. Keep permissions scoped to the resource and environment that each action needs.

For each row, design a success case and a denial case. Verify actions through the API and Azure resource access rather than through menu visibility. During a review, remove unused permissions, confirm that data ownership is checked, and record who approved elevated access and when it must be reviewed.`,
      },
      {
        title: 'Data protection and recovery checklist',
        type: 'Cheat sheet',
        summary: 'Match each layer of the proposed deployment to a concrete control and a verification step.',
        content: `Transport. Enable HTTPS for browser traffic and verify server certificates for database connections. Check that redirects, API links, and downloadable resources use HTTPS.

Storage. Keep student scores in the relational store and course files in a private Blob container. Verify encryption settings, audit access, and keep any file grants short and scoped. Confirm that data at rest remains protected in backups.

Secrets. Prefer managed identity for access supported by the Azure service. Keep other required secrets in Key Vault. Verify that deployments, logs, and responses contain no secret values.

Recovery. Pick a maximum tolerable loss of recent data and a target recovery time. Restore into a restricted environment, verify sample progress records, retest role permissions, and measure how long recovery takes.`,
      },
      {
        title: 'Triage an instructor-report access anomaly',
        type: 'Worked example',
        summary: 'Use a fictional alert to connect telemetry, audit evidence, containment, and recovery checks.',
        content: `Scenario. A dashboard reports 45 denied instructor-report requests in ten minutes and a successful instructor report at 10:12. An assessment begins at 10:00, and a routing change went live at 09:50. The team checks when the increase began, which roles made the requests, and whether the legitimate instructor report is expected. A denial count alone cannot establish that records were exposed.

Investigation. Logs show that a new learner dashboard button led to the instructor endpoint. Learner requests received access denials. The audit entry at 10:12 belongs to an instructor authorized to view that class. Review any remaining unexpected successes and use request IDs to correlate telemetry with audit evidence.

Resolution. Correct the learner link and verify that learners can load their dashboard while the instructor endpoint still denies their requests. Confirm an authorized instructor can read the expected summary. Note the timestamps, findings, and test outcomes. If evidence had instead shown unauthorized access, the team would contain the affected access and follow its incident process.`,
      },
    ],
    assessment: {
      title: 'Secure a Study Sphere rollout',
      description: 'Review role boundaries, service permissions, data protection, and incident response in a proposed Azure deployment.',
      durationMinutes: 12,
      questions: [
        {
          prompt: 'The instructor menu is hidden for learners, but the API still returns instructor summaries whenever a session is valid. Which change protects these summaries?',
          options: ['Change the instructor route to a less visible name', 'Create a second menu for learners', 'Require the instructor role and authorized scope at the API endpoint', 'Enable encryption at rest on the reports database'],
          answer: 2,
          explanation: 'API authorization must check the caller’s role and data scope before returning protected records. Navigation and storage encryption serve separate purposes.',
        },
        {
          prompt: 'The live app can update scores and run schema migrations using the same database identity. Which redesign preserves both workflows with narrower access?',
          options: ['Place the current broad credential in Key Vault and share it with both workloads', 'Assign narrow runtime permissions and use a separate migration identity for approved deployments', 'Give the runtime identity full access only in the production environment', 'Use instructor accounts to run migrations through the learner API'],
          answer: 1,
          explanation: 'Separating runtime and deployment identities reduces what a routine application session can do while preserving schema changes during authorized releases.',
        },
        {
          prompt: 'A PDF is restricted to enrolled learners. The proposed design stores it in a private Blob container. Which delivery flow preserves the restriction?',
          options: ['Verify enrollment and then provide a narrowly scoped, short-lived read grant', 'Authorize every signed-in user and rely on the course menu to guide them', 'Issue a permanent container-wide read grant to meet download needs', 'Encrypt the blob at rest and make its download URL public'],
          answer: 0,
          explanation: 'Checking enrollment enforces the intended audience. A narrowly scoped, short-lived grant limits access to the selected file for the time needed.',
        },
        {
          prompt: 'An audit alert shows a large increase in denied report requests after a deployment. What is the most useful first triage step?',
          options: ['Increase the alert threshold to match the new traffic', 'Treat every observed denial as evidence of a successful disclosure', 'Remove the denial records so they do not bias the review', 'Compare request timestamps, roles, outcomes, and release activity in the affected window'],
          answer: 3,
          explanation: 'Correlating relevant evidence helps distinguish a routing mistake, legitimate activity, and possible misuse. Denials show that those requests were refused.',
        },
        {
          prompt: 'The proposed Azure SQL Database has encrypted backups. A teammate restores one to a test environment and plans to give everyone read access. Which approach protects the restored records?',
          options: ['Open read access because the backup file used encryption', 'Use restricted restore access, limit who can read the database, and verify the restored records with authorized tests', 'Set a short lifetime for the restore and grant everyone access during that period', 'Move the restore into a shared environment and rely on HTTPS for reader permissions'],
          answer: 1,
          explanation: 'Encryption protects backup data at rest. Restored records also require access restrictions, an appropriate environment, and authorized verification.',
        },
        {
          prompt: 'The team confirms that an authorization regression exposed a limited set of reports. Which response best covers containment and verified recovery?',
          options: ['Remove the instructor link, inspect the dashboard, and close the incident', 'Revoke the affected access, preserve evidence, correct the API policy, and retest both roles', 'Restart the application, delete the audit records, and wait for the alert to clear', 'Restore a database backup and keep the current authorization policy'],
          answer: 1,
          explanation: 'Containment limits further exposure, preserved evidence supports investigation, and direct permission tests verify that the policy has been restored.',
        },
      ],
    },
  },
  'system-design': {
    lessons: [
      {
        title: 'API contracts and safe retries',
        content: `An API contract specifies the request, the response, and predictable errors. For the Study Sphere course endpoint, a signed-in browser requests a course by slug. The response includes the course, lessons, and quiz choices. Completion flags depend on the current learner. The server keeps the answer key and accepts selected options when grading. Use HTTP statuses consistently, such as 401 when sign-in is required, 403 when the signed-in role lacks access, and 404 when a course is missing.

A request can time out after the server writes to the database. The browser may retry without knowing what happened to the first request. Study Sphere gives lesson completion idempotent behavior by storing one row per learner and lesson. Repeating the completion request leaves the learner with one recorded completion.

Two intentional quiz attempts are both meaningful. A proposed safety improvement would give each intended attempt a client-generated idempotency key, scoped to the learner. The server would save the attempt and the key atomically, return the saved result when a matching request repeats, and reject reuse of the same key with a different submission. A deliberate retake would use a new key.`,
      },
      {
        title: 'Bottlenecks, pagination, and caching',
        content: `A bottleneck is the part of the system that limits throughput or increases latency. If opening the instructor report is slow, measure the time spent in the database, API, and browser. Otherwise it is easy to spend effort on the wrong tier. A targeted index or bounded query can reduce database work for a report that scans many rows.

Long audit histories benefit from pagination. A stable order, such as timestamp descending followed by event ID descending, gives each record a definite position. A cursor can encode the last timestamp and ID from the current page. The next query returns rows older than that pair, including a tie-breaker for events recorded at the same time.

Caching helps when many people request the same content and it changes infrequently. If a future catalogue response contains only shared course metadata, it could use a bounded cache lifetime. A response containing learner progress or instructor data needs separate handling. Study Sphere's session-backed API uses no-store for these responses. A redesign should preserve that protection for personalized data.`,
      },
      {
        title: 'Design for observability and availability',
        content: `Observability helps you infer why a system behaves the way it does. Metrics show trends such as request count, error rate, and 95th-percentile latency. Logs can associate an event with an operation and timestamp. Traces follow a request across components and can show whether the browser waited on the API or the API waited on a database call. Request IDs help correlate events without recording credentials or quiz answers.

Availability describes whether users can successfully use the service. Define it around important actions, such as opening a lesson and saving a quiz. If 9,950 out of 10,000 valid course requests succeed, the measured success rate is 99.5% for that period. Track latency alongside success so a service can detect slow but technically successful requests.

If the database is unavailable, the interface should show that a save could not be confirmed and preserve work for a retry when feasible. In a proposed Azure deployment, App Service health checks can help take unhealthy instances out of request routing, and Azure Monitor can surface a sustained rise in failures. Local SQLite and the hosted demo's D1 adapter both use relational data, but each deployment needs its own health and recovery tests.`,
      },
    ],
    practice: [
      {
        prompt: 'A lesson completion request times out, and the learner clicks Complete again. What behavior preserves progress totals?',
        options: [
          'Record a completion for every request and count the attempts',
          'Allow one completion per learner and lesson and return its completed state',
          'Allow one completion per lesson across the entire class',
          'Wait for an instructor to reconcile completed lessons each day',
        ],
        answer: 1,
        explanation: 'One completion per learner and lesson gives retries the same final state while allowing many learners to complete the same lesson.',
      },
      {
        prompt: 'What combination provides a stable pagination cursor when many audit events share the same timestamp?',
        options: [
          'Timestamp and event ID in the list’s sort order',
          'Page size and total row count',
          'Timestamp by itself',
          'The actor’s display name and page number',
        ],
        answer: 0,
        explanation: 'Timestamp sets the main ordering and event ID breaks ties. Together they locate a precise page boundary.',
      },
      {
        prompt: 'Which source can show that a slow quiz request spent most of its time in a database call?',
        options: [
          'A log of average daily sign-ins',
          'A graph of total questions in the course',
          'A request trace with timed API and database spans',
          'A timestamp on the most recent course edit',
        ],
        answer: 2,
        explanation: 'A trace breaks the request into timed operations, making it possible to locate the part responsible for the delay.',
      },
    ],
    materials: [
      {
        title: 'Design an API for a study workflow',
        type: 'Study guide',
        summary: 'Turn a learner action into a testable API contract with access checks, outcomes, and retry rules.',
        content: `Start with the learner's goal. For lesson completion, the screen needs to show that the signed-in student finished a specific lesson. Identify the lesson in the route and the learner in the session. Define a short success response with completed set to true. A missing session, missing permission, or missing lesson should each have a predictable response.

Give persistence a rule. The database identifies one completion by the pair of user ID and lesson ID. The API can report success once that pair exists. If a request times out, another completion request for the same pair is safe. For a quiz retake, design separate behavior because attempts are a history. Document when a request represents a retry and when it represents a new attempt.

Review the contract with four cases. Test the normal request, a repeated request, a request from an account without the right role, and a missing lesson. Check both the API response and the stored rows. A test passes when the visible result and the database state agree.`,
      },
      {
        title: 'Read performance and reliability signals',
        type: 'Cheat sheet',
        summary: 'Choose the metric and first investigation for common learning-platform problems.',
        content: `Request rate counts calls in a time window. Track it by operation to see whether sign-in, lesson reads, or submissions are driving demand. Throughput is the amount of work successfully processed in the same window.

Error rate is failed requests divided by relevant requests. Separate expected client errors, such as validation failures, from server failures. A spike on one route deserves a route-level investigation even if overall service traffic looks healthy.

Median latency describes a typical request. The 95th percentile describes the time at or below which roughly 95% of requests finish. A stable median and rising p95 suggest that a smaller group of requests has become slow. Break this down by route and inspect slow traces.

Database query duration, rows visited, and connection usage help explain data-layer delays. Compare measurements before and after a targeted change. Request identifiers can connect logs and traces without including passwords, session tokens, or exact quiz answers.`,
      },
      {
        title: 'Plan for a class quiz deadline',
        type: 'Worked example',
        summary: 'Estimate peak traffic for a classroom scenario and decide what to measure before scaling.',
        content: `Suppose 1,200 students complete a quiz during five minutes. Each opens the course, submits once, and reloads progress. That is 3,600 API calls over 300 seconds, or 12 requests per second on average. It includes 1,200 quiz writes, or 4 writes per second on average. A deadline can bunch traffic. If half the class submits in 15 seconds, that portion alone produces 40 quiz writes per second.

Test the two patterns with sample accounts and data. Record throughput, p95 latency, server errors, and the time spent performing quiz writes. Also check the stored attempt count against successful submissions. If database writes dominate the slowest requests, inspect query and transaction cost before adding web instances.

State the capacity result for the measured traffic pattern and environment. Local SQLite measurements describe the local demo. A proposed Azure App Service and Azure SQL Database deployment should be measured independently using its own instance sizes and database workload.`,
      },
    ],
    assessment: {
      title: 'System Design Scenario Assessment',
      description: 'Make API, performance, and availability decisions for a growing learning platform.',
      durationMinutes: 12,
      questions: [
        {
          prompt: 'The browser times out after submitting a quiz. Retaking is allowed. Which proposed API design distinguishes a retry from a new attempt?',
          options: [
            'Keep only the highest-scoring attempt and overwrite it on every request',
            'Treat every repeated submission of identical answers as the same attempt forever',
            'Require a key per intended attempt and atomically store it with the result',
            'Use the request’s arrival time as the only identifier',
          ],
          answer: 2,
          explanation: 'Reusing a key identifies a retry even after a timeout. Generating a new key identifies a new attempt. Atomic persistence closes the gap between writing and deduplicating.',
        },
        {
          prompt: 'A course response includes shared lesson text and the signed-in learner’s completion flags. Which redesign safely improves cache reuse?',
          options: [
            'Cache the entire response by course slug for everyone',
            'Cache shared catalogue metadata separately and keep learner progress responses no-store',
            'Keep the same cache key and update completion flags from whichever learner opens the course next',
            'Set a short cache lifetime on the mixed response and let all learners share it',
          ],
          answer: 1,
          explanation: 'Shared metadata can be reused across sessions. Fetching progress separately preserves the learner-specific access boundary.',
        },
        {
          prompt: 'The median report latency is unchanged, but p95 rose from 400 ms to 1,500 ms. What is the most useful next step?',
          options: [
            'Investigate the slower tail by route and inspect timed database and API spans',
            'Double every web instance because the overall median is low',
            'Track the median alone because most requests still finish on time',
            'Reduce the report refresh interval before examining the slower requests',
          ],
          answer: 0,
          explanation: 'The changed percentile points to a subset of slow requests. Route breakdowns and traces can locate the affected operation.',
        },
        {
          prompt: 'A learner sees a spinner for several seconds and the database write times out before the API confirms completion. How should the UI respond?',
          options: [
            'Mark the completion as confirmed and silently clear it after sign-out',
            'Change the course to read-only and require a new account',
            'Keep the spinner active until the learner leaves the page',
            'Show that saving could not be confirmed and allow a safe retry or state check',
          ],
          answer: 3,
          explanation: 'The UI cannot infer the database state from a timeout. A state check or idempotent retry resolves uncertainty while giving the learner a clear status.',
        },
        {
          prompt: 'An instructor pages through events ordered by creation time. New events arrive and some timestamps are equal. Which change gives a reliable boundary?',
          options: [
            'Recompute a numbered offset from the latest event count before every page',
            'Use a cursor containing the prior page’s last timestamp and event ID with the same sort order',
            'Change the event order per page so recent entries appear more often',
            'Use the last timestamp alone and skip all records with that timestamp',
          ],
          answer: 1,
          explanation: 'Consistent ordering and a unique tie-breaker let the next page begin after the precise last row. An offset may shift when new rows arrive.',
        },
        {
          prompt: 'During a five-minute deadline, 600 students each open a course and submit one quiz. Half the students submit in the final 10 seconds. What should the write-load test cover?',
          options: [
            'Two writes per second, based on 600 submissions averaged over five minutes',
            'Four writes per second, counting each course read as another write',
            'At least 30 quiz writes per second for the final burst, alongside concurrent reads',
            'Sixty quiz writes per second for the final burst because all students opened the course',
          ],
          answer: 2,
          explanation: 'Three hundred submissions in 10 seconds is 30 writes per second for the final burst. The five-minute average hides this peak, and course opens contribute read load.',
        },
      ],
    },
  },
  'dbms': {
    lessons: [
      {
        title: 'Write accurate aggregate queries',
        content: `Start by choosing the grain of the result, meaning what one output row represents. One row per course calls for grouping by a course identifier. COUNT(*) counts input rows, COUNT(attempt.id) counts rows with an attempt ID, and COUNT(DISTINCT attempt.user_id) counts distinct learners with attempts. These measures can return different values for the same course.

When a report includes courses with zero attempts, start from courses and left join to attempts. Put optional filters on the attempt side into the join condition if empty courses should remain. For example, adding a date filter to the WHERE clause generally removes the joined rows with no matching attempt because their attempt date is null.

Joining two one-to-many collections directly can multiply rows. Joining two progress rows and three attempts for one course can produce six rows. Build separate summaries at the course grain, then join those summaries to courses before displaying totals.`,
      },
      {
        title: 'Protect related writes with ACID',
        content: `ACID describes four properties of transactions. Atomicity means the whole change is applied together or rolled back. Consistency means a committed change preserves declared constraints and application invariants. Isolation controls how concurrent operations observe one another. Durability means a successful commit survives failures covered by the database's guarantees.

In Study Sphere, a lesson completion has a composite primary key on user_id and lesson_id. If two requests try to complete the same lesson at nearly the same time, the constraint protects the database even if both requests initially saw it as unfinished. The API can handle the conflict as a successful repeat of the same completion.

The demo's database records a completion audit event with an insert trigger. The trigger runs as part of the statement that inserts the completion. If the insert never occurs because the completion already exists, a second completion audit event should not be produced. Triggers make this behaviour apply to every writer using the same table schema.`,
      },
      {
        title: 'Choose and verify an index',
        content: `A database index maintains an alternative ordering of keys so it can find matching rows without inspecting every row. In the demo, a quiz attempt index starts with user_id and then course_id. It supports looking up one learner or a learner's attempts in a specific course. A separate index starting with course_id supports reporting queries that select a course first.

Index order matters for sorting as well as filtering. An index on (user_id, course_id, created_at DESC) is a candidate for a query that filters by one user and one course and asks for recent attempts. A course-wide time report has a different access pattern.

Use SQLite's EXPLAIN QUERY PLAN with representative data to see whether a query scans a table or searches an index. Measure response times under realistic traffic before adding an index, since every maintained index also consumes space and adds work to writes.`,
      },
    ],
    practice: [
      {
        prompt: 'A course has three attempts from two learners. Which expression returns the learner count if each attempt contains a user_id?',
        options: ['COUNT(*)', 'COUNT(a.id)', 'COUNT(DISTINCT a.user_id)', 'SUM(a.score)'],
        answer: 2,
        explanation: 'COUNT(DISTINCT a.user_id) counts each learner once, even if a learner submitted multiple attempts.',
      },
      {
        prompt: 'A completion insert and its audit insert are rolled back as a unit after an error. Which ACID property does this illustrate most directly?',
        options: ['Atomicity', 'Isolation', 'Durability', 'Consistency'],
        answer: 0,
        explanation: 'Atomicity groups the changes into an all-or-nothing outcome. A rollback leaves neither of the related inserts committed.',
      },
      {
        prompt: 'Which index order best matches attempts filtered by user_id and course_id and sorted by newest attempt first?',
        options: ['(course_id, score, total)', '(created_at, score, course_id)', '(score, user_id, created_at)', '(user_id, course_id, created_at DESC)'],
        answer: 3,
        explanation: 'Put the two equality filters first, followed by the requested sort column. Confirm the database uses the index with the query plan.',
      },
    ],
    materials: [
      {
        title: 'Read the Study Sphere Schema',
        type: 'Study guide',
        summary: 'Trace the primary and foreign keys that connect users, lessons, progress, and grades.',
        content: `Start with users.id and courses.id. Each lesson has its own id and a course_id referencing courses.id. A course therefore has zero or more lessons. The unique combination of course_id and position gives each lesson a distinct place within its course.

lesson_progress connects users and lessons. Its primary key combines user_id and lesson_id. The same user may complete different lessons, and many users may complete one lesson. Each user and lesson pair has at most one row.

quiz_attempts uses a separate attempt id because one user may take the quiz for a course several times. The row records user_id, course_id, score, total, and created_at. Check constraints enforce a positive total and a score in range.

Draw the relationship arrows. Try to explain why deleting progress rows would change completion counts, while changing a course's title only needs one courses row update.`,
      },
      {
        title: 'SQL Reporting and Performance Notes',
        type: 'Cheat sheet',
        summary: 'Check grain, null handling, filters, and query plans before sharing a report.',
        content: `Grain. Write “one row per learner”, “one row per course”, or “one row per attempt” before choosing grouping columns. Summarise each detail collection at that grain before joining multiple summaries.

Counts. COUNT(*) counts joined output rows. COUNT(a.id) counts rows with an existing attempt. COUNT(DISTINCT a.user_id) counts learners with attempts. For a zero-attempt course preserved by a left join, COUNT(a.id) returns zero and AVG returns null.

Filters. Use parameters for values. For a left join, keep an optional right-side filter in ON when unpaired left rows should remain. Use a timestamp range with an inclusive start and exclusive end when defining date windows.

Performance. Read EXPLAIN QUERY PLAN, test realistic data volume, and compare measured read gains with write and storage costs. Use an explicit sort order with a stable final key when paginating.`,
      },
      {
        title: 'Keep Empty Courses in a Quiz Report',
        type: 'Worked example',
        summary: 'Build a per-course attempt count and mean score using a left join.',
        content: `Suppose the DP-900 course has attempts of 2/3 and 3/3, and the DBMS course has zero attempts. The report should show both courses. Use each attempt's percentage so the mean is still meaningful if quiz lengths vary in a later dataset.

SELECT c.slug, COUNT(a.id) AS attempts, ROUND(AVG(100.0 * a.score / a.total), 1) AS mean_score
FROM courses AS c
LEFT JOIN quiz_attempts AS a ON a.course_id = c.id
GROUP BY c.id, c.slug
ORDER BY c.slug;

DP-900 returns two attempts and 83.3%. DBMS returns zero attempts and a null mean. Display the missing mean as “No attempts”. The decimal literal 100.0 makes the expression calculate a fractional percentage. The score range and positive total are enforced by the quiz_attempts checks.

If you add a date window, place the attempt date conditions in ON to keep courses with no attempts during that window.`,
      },
    ],
    assessment: {
      title: 'DBMS Assessment',
      description: 'Use Study Sphere data to reason about queries, integrity, transactions, and index design.',
      durationMinutes: 12,
      questions: [
        {
          prompt: 'Which attempt-count expression returns zero for a course preserved by a left join when it has zero attempts?',
          options: ['COUNT(*)', 'COUNT(a.id)', 'COUNT(c.id)', 'COUNT(DISTINCT c.id)'],
          answer: 1,
          explanation: 'The left join preserves the course row with null attempt columns. COUNT(a.id) excludes that null attempt ID.',
        },
        {
          prompt: 'An instructor report joins a course directly to two completion rows and three attempt rows. How should the query avoid counting six rows in each measure?',
          options: ['Change both joins to inner joins', 'Order the combined results by course', 'Add a search index to each course title', 'Aggregate each collection per course before joining'],
          answer: 3,
          explanation: 'Separate aggregation produces one summary row per course from each collection, so joining results does not multiply their detail rows.',
        },
        {
          prompt: 'Two requests concurrently mark the same lesson complete for one learner. Which schema choice makes duplicate progress impossible at the database boundary?',
          options: ['A composite primary key on user_id and lesson_id', 'A foreign key on lesson_id by itself', 'An index on completed_at without a uniqueness constraint', 'A separate generated ID for each request'],
          answer: 0,
          explanation: 'The composite key enforces uniqueness of the learner and lesson combination even when the requests overlap.',
        },
        {
          prompt: 'A reporting transaction reads attempt totals consistently while another transaction inserts attempts. Which ACID property governs what concurrent writes the report can observe?',
          options: ['Durability', 'Atomicity', 'Isolation', 'Foreign key integrity'],
          answer: 2,
          explanation: 'Isolation controls what one transaction can observe from transactions that overlap it.',
        },
        {
          prompt: 'Which index best supports a frequent lookup of audit events for one user ordered by newest timestamp, assuming created_at values are in a sortable format?',
          options: ['(created_at, action)', '(user_id, created_at DESC)', '(action, user_id)', '(details, user_id)'],
          answer: 1,
          explanation: 'The user ID first narrows the searched range, and the timestamp next provides that user’s events in order.',
        },
        {
          prompt: 'Course names appear in many lesson rows, and renaming a course leaves some lessons with the old name. Which schema revision directly resolves the redundancy?',
          options: ['Extend each lesson’s primary key to include the course name', 'Add a separate copy of the name to quiz attempts', 'Add an index to the course name in every lesson row', 'Store the name on courses and reference the course by its ID from lessons'],
          answer: 3,
          explanation: 'Keeping one authoritative course row removes the repeated name and ensures joined reads pick up updates.',
        },
      ],
    },
  },
};
