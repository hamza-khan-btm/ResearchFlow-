# System design

```mermaid
flowchart LR
  B[React app in the browser] -->|JSON over /api, session cookie| S[Express server]
  S --> D[(SQLite file)]
  S --> F[Private uploads folder]
```

Every request passes the same steps: session, role, project access, input validation, then the change itself.

## Database

```mermaid
erDiagram
  departments ||--o{ users : has
  departments ||--o{ projects : has
  departments |o--o{ deadlines : "limits (empty = all)"
  users ||--o{ sessions : opens
  users |o--o{ projects : supervises
  projects ||--o{ project_members : has
  users ||--o| project_members : "student joins one"
  projects ||--o{ objectives : has
  projects ||--o{ milestones : has
  projects ||--o{ progress_updates : has
  projects ||--o{ experiments : has
  projects ||--o{ documents : has
  documents ||--|{ document_versions : has
  objectives |o--o{ feedback : gets
  milestones |o--o{ feedback : gets
  document_versions |o--o{ feedback : gets
  users ||--o{ feedback : writes
```

The exact columns are in `server/src/migrations/`. Rules kept by the database itself:

- One project per student, one weekly update per student per week, one row per document version.
- A feedback row belongs to exactly one objective, milestone or document version.
- Roles and statuses accept only the known values.

Sprint 4 adds its own tables (analysis, summaries, explanations). They are not created yet.

## API

All paths start with `/api`. `P` means `/projects/:projectId`.

| Area | Endpoints |
| --- | --- |
| Sign-in | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/password` |
| Users | `GET POST /users`, `PUT /users/:id` |
| Departments | `GET POST /departments`, `PUT DELETE /departments/:id` |
| Deadlines | `GET POST /deadlines`, `PUT DELETE /deadlines/:id` |
| Projects | `GET POST /projects`, `GET PUT P` |
| Objectives | `GET POST P/objectives`, `PUT DELETE P/objectives/:id`, `POST P/objectives/:id/submit`, `POST P/objectives/:id/review` |
| Milestones | Same as objectives, under `P/milestones` |
| Weekly updates | `GET POST P/progress`, `PUT P/progress/:id` |
| Experiments | `GET POST P/experiments`, `PUT DELETE P/experiments/:id` |
| Documents | `GET POST P/documents`, `POST P/documents/:id/versions`, `GET P/documents/versions/:id/file`, `POST P/documents/versions/:id/review` |
| Dashboard | `GET /dashboard` |
| Report | `GET /reports/projects`, add `?format=csv` for a file |

Errors are `{ "error": "message", "fields": { "email": "message" } }` with a matching HTTP status.
