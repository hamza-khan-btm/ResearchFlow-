// The one rule for who can see which project. Every list, page and report uses it.
const VISIBLE = `(
  :role = 'admin'
  OR (:role = 'supervisor' AND p.supervisor_id = :user)
  OR (:role = 'student' AND EXISTS (SELECT 1 FROM project_members m WHERE m.project_id = p.id AND m.student_id = :user))
)`;

const visibleTo = (user) => ({ role: user.role, user: user.id });

export function findProject(db, user, projectId) {
  return db
    .prepare(
      `SELECT p.id, p.title, p.description, p.status, p.department_id, p.supervisor_id, p.created_at,
         d.name AS department, s.name AS supervisor
       FROM projects p JOIN departments d ON d.id = p.department_id LEFT JOIN users s ON s.id = p.supervisor_id
       WHERE p.id = :id AND ${VISIBLE}`,
    )
    .get({ id: projectId, ...visibleTo(user) });
}

export function projectMembers(db, projectId) {
  return db
    .prepare(
      `SELECT u.id, u.name, u.email FROM project_members m JOIN users u ON u.id = m.student_id
       WHERE m.project_id = ? ORDER BY u.name`,
    )
    .all(projectId);
}

// One row per project with its progress numbers.
export function listProjects(db, user) {
  return db
    .prepare(
      `SELECT p.id, p.title, p.status, d.name AS department, s.name AS supervisor,
         (SELECT group_concat(name, ', ') FROM
           (SELECT u.name FROM project_members m JOIN users u ON u.id = m.student_id
            WHERE m.project_id = p.id ORDER BY u.name)) AS students,
         (SELECT count(*) FROM objectives WHERE project_id = p.id) AS objectives,
         (SELECT count(*) FROM objectives WHERE project_id = p.id AND status = 'approved') AS objectives_approved,
         (SELECT count(*) FROM milestones WHERE project_id = p.id) AS milestones,
         (SELECT count(*) FROM milestones WHERE project_id = p.id AND status = 'approved') AS milestones_approved,
         (SELECT count(*) FROM milestones
          WHERE project_id = p.id AND status <> 'approved' AND due_date < date('now', 'localtime')) AS milestones_overdue,
         (SELECT count(*) FROM documents WHERE project_id = p.id) AS documents,
         (SELECT max(week_start) FROM progress_updates WHERE project_id = p.id) AS last_update_week
       FROM projects p JOIN departments d ON d.id = p.department_id LEFT JOIN users s ON s.id = p.supervisor_id
       WHERE ${VISIBLE}
       ORDER BY p.status = 'active' DESC, p.title`,
    )
    .all(visibleTo(user));
}
