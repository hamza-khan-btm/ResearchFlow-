import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from './helpers.js';

test('each role gets its own dashboard', async (t) => {
  const { db, withProject } = await startApp(t);
  const { ali, sara, nawaz, other, admin } = await withProject();
  db.exec(`
    INSERT INTO projects (title, department_id) VALUES ('Alone', 1);
    INSERT INTO objectives (project_id, text, status) VALUES (1, 'Goal', 'submitted'), (1, 'Draft', 'draft'), (2, 'Foreign', 'submitted');
    INSERT INTO milestones (project_id, title, due_date) VALUES (1, 'Late', '2020-01-01');
    INSERT INTO documents (project_id, title, type) VALUES (1, 'Report', 'report');
    INSERT INTO document_versions (document_id, version, original_name, stored_name, size, uploaded_by, status)
      VALUES (1, 1, 'a.pdf', 'a', 1, 1, 'submitted'), (1, 2, 'a.pdf', 'b', 1, 1, 'approved');
    INSERT INTO deadlines (title, due_date) VALUES ('Past', '2020-01-01'), ('Next', '2999-01-01')`);
  await nawaz('POST', '/projects/1/objectives/1/review', { decision: 'comment', comment: 'Soon' });
  await nawaz('POST', '/projects/1/documents/versions/2/review', { decision: 'comment', comment: 'Fine' });

  const student = (await ali('GET', '/dashboard')).body;
  assert.equal(student.project.title, 'One');
  assert.deepEqual(student.feedback.map((f) => [f.tab, f.subject]), [['documents', 'Report'], ['objectives', 'Goal']]);
  assert.deepEqual(student.deadlines.map((d) => d.title), ['Next']);
  assert.equal((await sara('GET', '/dashboard')).body.project, null);

  const supervisor = (await nawaz('GET', '/dashboard')).body;
  assert.deepEqual(supervisor.waiting.map((w) => w.subject), ['Goal'], 'a replaced version is not waiting');
  assert.equal(supervisor.projects.length, 1);
  assert.deepEqual((await other('GET', '/dashboard')).body.waiting, []);

  const coordinator = (await admin('GET', '/dashboard')).body;
  assert.equal(coordinator.totals.active, 2);
  assert.equal(coordinator.totals.students_without_project, 1);
  assert.deepEqual(coordinator.attention.map((p) => p.title), ['Alone', 'One']);
});

test('report: scoped by role, safe CSV', async (t) => {
  const { db, withProject } = await startApp(t);
  const { ali, nawaz, admin } = await withProject();
  db.exec(`INSERT INTO projects (title, department_id) VALUES ('=cmd "x"', 1)`);
  assert.equal((await ali('GET', '/reports/projects')).status, 403);
  assert.equal((await nawaz('GET', '/reports/projects')).body.length, 1);
  const csv = await admin('GET', '/reports/projects?format=csv');
  assert.match(csv.headers.get('content-type'), /text\/csv/);
  assert.match(csv.body, /"'=cmd ""x"""/);
  assert.equal(csv.body.trim().split('\r\n').length, 3);
});
