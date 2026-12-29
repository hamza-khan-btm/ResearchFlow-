import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from './helpers.js';

const P = '/projects/1';

test('objective: add, edit, submit, then it is locked', async (t) => {
  const { withProject } = await startApp(t);
  const { ali } = await withProject();
  assert.equal((await ali('POST', `${P}/objectives`, { text: '  ' })).status, 400);
  const { id } = (await ali('POST', `${P}/objectives`, { text: 'Build a site' })).body;
  assert.equal((await ali('PUT', `${P}/objectives/${id}`, { text: 'Build one site' })).status, 204);
  assert.equal((await ali('POST', `${P}/objectives/${id}/submit`)).status, 204);
  assert.equal((await ali('POST', `${P}/objectives/${id}/submit`)).status, 409);
  assert.equal((await ali('PUT', `${P}/objectives/${id}`, { text: 'x' })).status, 409);
  assert.equal((await ali('DELETE', `${P}/objectives/${id}`)).status, 409);
  const [objective] = (await ali('GET', `${P}/objectives`)).body;
  assert.equal(objective.text, 'Build one site');
  assert.equal(objective.status, 'submitted');
});

test('only the student of the project can write', async (t) => {
  const { db, withProject } = await startApp(t);
  const { ali, sara, nawaz, admin } = await withProject();
  const { id } = (await ali('POST', `${P}/objectives`, { text: 'Mine' })).body;
  assert.equal((await sara('GET', `${P}/objectives`)).status, 404);
  assert.equal((await sara('DELETE', `${P}/objectives/${id}`)).status, 404);
  assert.equal((await nawaz('PUT', `${P}/objectives/${id}`, { text: 'x' })).status, 403);
  assert.equal((await admin('POST', `${P}/objectives`, { text: 'x' })).status, 403);

  // An id from another project is not reachable through my own project.
  db.exec("INSERT INTO projects (title, department_id) VALUES ('Two', 1); INSERT INTO objectives (project_id, text) VALUES (2, 'Theirs')");
  assert.equal((await ali('DELETE', `${P}/objectives/2`)).status, 404);

  db.exec("UPDATE projects SET status = 'completed' WHERE id = 1");
  assert.equal((await ali('POST', `${P}/objectives`, { text: 'late' })).status, 409);
});

test('weekly updates: one per student and week, own updates only', async (t) => {
  const { db, withProject } = await startApp(t);
  const { ids, ali, sara, nawaz } = await withProject();
  db.prepare('INSERT INTO project_members (project_id, student_id) VALUES (1, ?)').run(ids.sara);
  const update = { week_start: '2026-12-21', work_done: 'Schema' };
  assert.equal((await ali('POST', `${P}/progress`, { ...update, week_start: '2026-12-22' })).status, 400);
  assert.equal((await ali('POST', `${P}/progress`, { ...update, week_start: '2999-12-30' })).status, 400);
  const { id } = (await ali('POST', `${P}/progress`, update)).body;
  assert.equal((await ali('POST', `${P}/progress`, update)).status, 409);
  assert.equal((await sara('POST', `${P}/progress`, update)).status, 201);
  assert.equal((await sara('PUT', `${P}/progress/${id}`, update)).status, 404);
  assert.equal((await ali('PUT', `${P}/progress/${id}`, { ...update, blockers: 'None' })).status, 204);
  assert.equal((await nawaz('GET', `${P}/progress`)).body.length, 2);
});
