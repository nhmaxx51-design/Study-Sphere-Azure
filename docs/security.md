# Study Sphere security and data classification

The demonstration uses fictional learner accounts and sample activity. Its trust boundaries are the browser, the Node API and the selected database. The API derives the authenticated identity and checks role and resource ownership before returning or updating learner records.

## Threat model

| Threat | Application control |
| --- | --- |
| Spoofing | Salted PBKDF2-SHA256 password hashes, throttling for repeated failed sign-ins to known demo accounts and an expiring opaque session token. The database stores the token hash. |
| Tampering | Same-origin checks on writes, a session-bound CSRF token, input validation and bound SQL. The server checks the grading rules and deadline. |
| Repudiation | Assessment, mission, quiz and lesson changes trigger activity logs with actor, time and action. The instructor can review recent activity. |
| Information disclosure | Role and owner checks protect learner records, timed attempts and planner tasks. API responses use `Cache-Control: no-store`. The Content Security Policy limits browser content and the Studio uses an isolated runner. |
| Denial of service | JSON body limits, sign-in throttling and bounded runs in Coding Studio. |
| Elevation of privilege | The API reads roles from the account record and checks instructor reporting and student write permissions independently. |

## Local and Azure checklist

| Control | Local implementation | Deferred Azure evidence |
| --- | --- | --- |
| Identity and RBAC | Student and instructor routes use server-side access checks. Cookie is HttpOnly and SameSite=Lax. Logout revokes the stored session. | Run the same role and ownership checks against the deployed API. |
| HTTPS | The server defaults to HTTP on loopback. HTTPS requests use a Secure, host-scoped session cookie. | Enable HTTPS Only on App Service and verify the deployed cookie and TLS endpoint. |
| Credentials and secrets | The SQLite demo stores salted password hashes and accepts the sample logins in the README. | Use managed identity and Key Vault for any required cloud secrets. |
| Database access and firewall | The API uses a local SQLite file with foreign keys and constraints. Local filesystem permissions govern direct access to the file. | Restrict Azure SQL networking to approved application egress and verify the selected-network rule. |
| Files and activity | The app serves seeded learning material and persists audit events in SQLite. | Use a private Blob container, verify identity-based reads, and capture a synthetic audit event and monitoring evidence. |

## Data classification

| Data | Classification and placement |
| --- | --- |
| Accounts, progress, attempts, planner tasks and activity | Structured relational data stored in SQLite or Azure SQL Database. |
| Quiz options and draft answers | Structured rows linked to a question or timed attempt by key. |
| Result snapshots | Semi-structured JSON preserving the grade and explanations of a submitted timed assessment. |
| Learning text and example documents | The local release serves study content from its catalog. Unstructured documents can move to private Azure Blob Storage. |

The Azure SQL setup uses Azure CLI sign-in for the local Node process, encrypted connections with certificate validation and a firewall rule for the current client IP. A hosted release requires its own application identity, network and monitoring configuration. [Azure SQL setup](azure-sql.md) · [System design](design.md)
