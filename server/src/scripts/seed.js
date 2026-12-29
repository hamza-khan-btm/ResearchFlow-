// Fills an empty database with demo data. For development and the project demo only.
import { config } from '../config.js';
import { openDb, transaction } from '../db.js';
import { hashPassword } from '../lib/password.js';

const PASSWORD = 'demo-password';

if (config.production) {
  console.error('Demo data is not allowed in production.');
  process.exit(1);
}
const db = openDb(config.dbFile);
if (db.prepare('SELECT 1 FROM users').get()) {
  console.error('The database already has users. Demo data is only added to an empty one.');
  process.exit(1);
}

const hash = await hashPassword(PASSWORD);
const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const monday = (weeksAgo) => day(-((new Date().getUTCDay() + 6) % 7) - weeksAgo * 7);

transaction(db, () => {
  const insert = (table, row) => {
    const keys = Object.keys(row);
    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
    return db.prepare(sql).run(...Object.values(row)).lastInsertRowid;
  };
  const cs = insert('departments', { name: 'Computer Science' });
  const se = insert('departments', { name: 'Software Engineering' });
  const user = (role, name, email, department_id) =>
    insert('users', { role, name, email: `${email}@demo.test`, department_id, password_hash: hash });
  user('admin', 'Demo Coordinator', 'admin', cs);
  const supervisor = user('supervisor', 'Demo Supervisor', 'supervisor', cs);
  const student = user('student', 'Demo Student One', 'student', cs);
  const partner = user('student', 'Demo Student Two', 'student2', cs);
  const third = user('student', 'Demo Student Three', 'student3', se);
  user('student', 'Demo Student Four', 'student4', se);

  const library = insert('projects', {
    title: 'Library Seat Booking', description: 'A website where students reserve a library seat.', department_id: cs, supervisor_id: supervisor,
  });
  insert('project_members', { student_id: student, project_id: library });
  insert('project_members', { student_id: partner, project_id: library });
  const attendance = insert('projects', {
    title: 'Attendance by QR Code', description: 'Attendance for lab classes.', department_id: se,
  });
  insert('project_members', { student_id: third, project_id: attendance });

  const objective = insert('objectives', { project_id: library, text: 'Let students see free seats for each hour of the day.', status: 'approved' });
  insert('feedback', { objective_id: objective, author_id: supervisor, decision: 'approved', comment: 'Clear and testable.' });
  insert('objectives', { project_id: library, text: 'Send a reminder before a booking starts.', status: 'submitted' });
  insert('objectives', { project_id: library, text: 'Show usage numbers to the librarian.' });

  const design = insert('milestones', { project_id: library, title: 'Database design', due_date: day(-20), status: 'approved' });
  insert('feedback', { milestone_id: design, author_id: supervisor, decision: 'approved', comment: 'Good work.' });
  insert('milestones', { project_id: library, title: 'Sign-in and roles', due_date: day(-3), status: 'submitted' });
  insert('milestones', { project_id: library, title: 'Booking screen', due_date: day(21) });

  insert('progress_updates', {
    project_id: library, author_id: student, week_start: monday(1), work_done: 'Finished the tables and the sign-in page.', next_steps: 'Start the booking screen.',
  });
  insert('experiments', {
    project_id: library, author_id: student, title: 'Seat search with an index', performed_on: day(-5),
    method: 'Ran the free-seat query on 10,000 sample bookings, with and without an index on the date.',
    result: 'Both gave the same seats. The query with the index was faster.', conclusion: 'Keep the index.',
  });
  insert('deadlines', { title: 'Mid-term presentation', due_date: day(30) });
  insert('deadlines', { title: 'Proposal defence', due_date: day(14), department_id: se });
});
db.close();
console.log(`Demo data added. Sign in as admin@demo.test, supervisor@demo.test or student@demo.test with "${PASSWORD}".`);
