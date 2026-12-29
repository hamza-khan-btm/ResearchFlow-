// Admins see every deadline, others see those for everyone and for their department.
export function listDeadlines(db, user) {
  return db
    .prepare(
      `SELECT dl.id, dl.title, dl.due_date, dl.department_id, d.name AS department
       FROM deadlines dl LEFT JOIN departments d ON d.id = dl.department_id
       WHERE :admin OR dl.department_id IS NULL OR dl.department_id = :department
       ORDER BY dl.due_date, dl.id`,
    )
    .all({ admin: Number(user.role === 'admin'), department: user.department_id });
}
