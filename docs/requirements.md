# Requirements: Sprints 1 to 3

ResearchFlow manages undergraduate Final Year Projects (FYPs) for three kinds of user: students, supervisors and the FYP coordinator (admin). The approved proposal is the scope authority. This page covers the part being built now.

## Scope

| Sprint | Work | In this build |
| --- | --- | --- |
| 1 | Requirements, database and system design, UI wireframes | Yes |
| 2 | Authentication and roles, student, supervisor and admin modules | Yes |
| 3 | Document upload and review, milestone tracking, dashboards and reports | Yes |
| 4 | Dataset, NLP similarity, LLM summaries and explanations | No |
| 5 | Integration, deployment, user testing | No |

The literature review of Sprint 1 is written by the project team and is not part of this repository.

Never in scope: automatic grading, plagiarism checking, MS/PhD theses, a mobile app, ERP/LMS integration.

## Who may do what

| Action | Student | Supervisor | Admin |
| --- | --- | --- | --- |
| Open a project | Own project | Assigned projects | All |
| Create a project, assign group and supervisor | No | No | Yes |
| Edit project title and description | Own project | No | Yes |
| Add, edit, submit objectives and milestones | Own project | No | No |
| Approve them or request changes | No | Assigned projects | No |
| Submit weekly updates | Own project | No | No |
| Record experiments | Own project | No | No |
| Read weekly updates and experiments | Own project | Assigned projects | All |
| Upload documents and new versions | Own project | No | No |
| Comment on, approve or return a document | No | Assigned projects | No |
| Download documents | Own project | Assigned projects | All |
| Users, departments, deadlines | No | No | Yes |
| Project report | No | Assigned projects | All |

A project that is not yours answers "not found", so its existence is not revealed. A completed or archived project is read-only for students and supervisors.

In a group, each student changes only their own weekly updates and experiments.

## Status workflow

Objectives and milestones:

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> submitted: student submits
  submitted --> approved: supervisor approves
  submitted --> changes_requested: supervisor asks for changes
  changes_requested --> submitted: student submits again
  approved --> [*]
```

- Text can be edited or deleted only in `draft` and `changes_requested`.
- Asking for changes needs a comment.
- A document version starts as `submitted`. Changes are made by uploading a new version; only the latest version can be decided on.
- A milestone is overdue when its due date has passed and it is not approved.

## Decisions

| Topic | Choice | Reason |
| --- | --- | --- |
| Frontend | React with Vite and Tailwind CSS | One of the two options in the proposal |
| Backend | Node.js with Express | Proposal |
| Database | SQLite, built into Node.js | Runs with no setup. **The proposal names PostgreSQL**, so the team should confirm this with the supervisor |
| File storage | Private folder on the server | Simple; the file is reached only through the API |
| Sign-in | Server-side session in an httpOnly cookie | Can be ended at once when an account is deactivated |
