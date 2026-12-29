import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from './helpers.js';

const E = '/projects/1/experiments';
const experiment = { title: 'Index test', performed_on: '2026-12-21', method: 'Query with and without index' };

test('experiments: add, edit, read and delete', async (t) => {
  const { withProject } = await startApp(t);
  const { ali, nawaz, admin } = await withProject();
  assert.equal((await ali('POST', E, { ...experiment, method: ' ' })).status, 400);
  assert.equal((await ali('POST', E, { ...experiment, performed_on: '2999-12-30' })).status, 400);
  const added = await ali('POST', E, experiment);
  assert.equal(added.status, 201);
  assert.equal((await ali('PUT', `${E}/${added.body.id}`, { ...experiment, result: 'Faster' })).status, 204);
  for (const reader of [nawaz, admin]) {
    const [row] = (await reader('GET', E)).body;
    assert.equal(row.result, 'Faster');
    assert.equal(row.author, 'ali');
  }
  assert.equal((await ali('DELETE', `${E}/${added.body.id}`)).status, 204);
  assert.deepEqual((await ali('GET', E)).body, []);
});

test('experiments: only the author can change a record, and only in an active project', async (t) => {
  const { db, withProject } = await startApp(t);
  const { ids, ali, sara, nawaz, other, admin } = await withProject();
  const path = `${E}/${(await ali('POST', E, experiment)).body.id}`;
  for (const outsider of [sara, other]) assert.equal((await outsider('GET', E)).status, 404);
  for (const reader of [nawaz, admin]) {
    assert.equal((await reader('POST', E, experiment)).status, 403);
    assert.equal((await reader('PUT', path, experiment)).status, 403);
    assert.equal((await reader('DELETE', path)).status, 403);
  }
  // A group partner reads the record but cannot change it.
  db.prepare('INSERT INTO project_members (project_id, student_id) VALUES (1, ?)').run(ids.sara);
  assert.equal((await sara('GET', E)).body.length, 1);
  assert.equal((await sara('PUT', path, experiment)).status, 404);
  assert.equal((await sara('DELETE', path)).status, 404);

  db.exec("UPDATE projects SET status = 'completed' WHERE id = 1");
  assert.equal((await ali('POST', E, experiment)).status, 409);
  assert.equal((await ali('PUT', path, experiment)).status, 409);
  assert.equal((await ali('DELETE', path)).status, 409);
  assert.equal((await ali('GET', E)).body.length, 1);
});
