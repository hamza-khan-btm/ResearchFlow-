import { listDeadlines } from './deadlines.js';
import { listProjects } from './projects.js';

export function dashboardFor(db, user) {
  const day = db.prepare("SELECT date('now', 'localtime') AS day").get().day;
  const deadlines = listDeadlines(db, user).filter((d) => d.due_date >= day).slice(0, 5);
  const projects = listProjects(db, user);
  if (user.role === 'student') {
    const project = projects[0] ?? null;
    return {
      deadlines,
      project,
      milestones: project ? nextMilestones(db, project.id) : [],
      feedback: project ? latestFeedback(db, project.id) : [],
    };
  }
  if (user.role === 'supervisor') {
    return { deadlines, projects: projects.filter((p) => p.status === 'active'), waiting: waitingFor(db, user.id) };
  }
  const active = projects.filter((p) => p.status === 'active');
  return {
    deadlines,
    totals: {
      active: active.length,
      completed: projects.filter((p) => p.status === 'completed').length,
      ...db
        .prepare(
          `SELECT (SELECT count(*) FROM users WHERE role = 'student' AND active = 1) AS students,
             (SELECT count(*) FROM users WHERE role = 'supervisor' AND active = 1) AS supervisors,
             (SELECT count(*) FROM users u WHERE role = 'student' AND active = 1
                AND NOT EXISTS (SELECT 1 FROM project_members WHERE student_id = u.id)) AS students_without_project`,
        )
        .get(),
    },
    attention: active.filter((p) => !p.supervisor || !p.students || p.milestones_overdue > 0),
  };
}

function nextMilestones(db, projectId) {
  return db
    .prepare(
      `SELECT id, title, due_date, status FROM milestones
       WHERE project_id = ? AND status <> 'approved' ORDER BY due_date, id LIMIT 5`,
    )
    .all(projectId);
}

// Every kind of feedback, with the name of the thing it is about and the tab that shows it.
function latestFeedback(db, projectId) {
  return db
    .prepare(
      `SELECT f.id, f.decision, f.comment, f.created_at, u.name AS author,
         coalesce(o.text, m.title, d.title) AS subject,
         CASE WHEN o.id THEN 'objectives' WHEN m.id THEN 'milestones' ELSE 'documents' END AS tab
       FROM feedback f
       JOIN users u ON u.id = f.author_id
       LEFT JOIN objectives o ON o.id = f.objective_id
       LEFT JOIN milestones m ON m.id = f.milestone_id
       LEFT JOIN document_versions v ON v.id = f.document_version_id
       LEFT JOIN documents d ON d.id = v.document_id
       WHERE :project IN (o.project_id, m.project_id, d.project_id)
       ORDER BY f.id DESC LIMIT 5`,
    )
    .all({ project: projectId });
}

// Submitted work in the supervisor's active projects. Of a document only the latest version counts.
function waitingFor(db, supervisorId) {
  return db
    .prepare(
      `WITH mine AS (SELECT id, title FROM projects WHERE supervisor_id = ? AND status = 'active')
       SELECT 'objectives' AS tab, o.id AS id, o.text AS subject, p.id AS project_id, p.title AS project
         FROM objectives o JOIN mine p ON p.id = o.project_id WHERE o.status = 'submitted'
       UNION ALL
       SELECT 'milestones', m.id, m.title, p.id, p.title
         FROM milestones m JOIN mine p ON p.id = m.project_id WHERE m.status = 'submitted'
       UNION ALL
       SELECT 'documents', d.id, d.title, p.id, p.title
         FROM documents d JOIN mine p ON p.id = d.project_id
         JOIN document_versions v ON v.document_id = d.id
         WHERE v.status = 'submitted'
           AND v.version = (SELECT max(version) FROM document_versions WHERE document_id = d.id)
       ORDER BY project, tab, id`,
    )
    .all(supervisorId);
}
