import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { startApp } from './helpers.js';

const D = '/projects/1/documents';

function form(content = '%PDF-1.7 text', name = 'رپورٹ.pdf', fields = { title: 'Report', type: 'report' }) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  data.set('file', new File([content], name));
  return data;
}

test('upload, review, new version, approve', async (t) => {
  const { withProject } = await startApp(t);
  const { ali, nawaz } = await withProject();
  assert.equal((await ali('POST', D, form())).status, 201);
  assert.equal((await nawaz('POST', `${D}/versions/1/review`, { decision: 'changes_requested', comment: 'Add results' })).status, 204);
  assert.equal((await ali('POST', `${D}/1/versions`, form('%PDF-1.7 second'))).status, 204);
  assert.equal((await nawaz('POST', `${D}/versions/1/review`, { decision: 'approved' })).status, 409, 'old version');
  assert.equal((await nawaz('POST', `${D}/versions/2/review`, { decision: 'approved' })).status, 204);

  const [document] = (await ali('GET', D)).body;
  assert.deepEqual(document.versions.map((v) => [v.version, v.status]), [[2, 'approved'], [1, 'changes_requested']]);
  assert.equal(document.versions[1].original_name, 'رپورٹ.pdf');
  assert.equal(document.versions[1].feedback[0].comment, 'Add results');
  assert.equal(document.versions[0].stored_name, undefined);
  const file = await nawaz('GET', `${D}/versions/2/file`);
  assert.equal(file.body, '%PDF-1.7 second');
  assert.match(file.headers.get('content-disposition'), /^attachment/);
});

test('refused uploads leave no file behind', async (t) => {
  const { uploadDir, withProject } = await startApp(t);
  const { ali } = await withProject();
  const refused = [
    [form('<script>', 'page.html'), 400],
    [form('<script>', 'fake.pdf'), 400],
    [form('%PDF-1', 'a.pdf', { title: '', type: 'report' }), 400],
    [form('%PDF-1', 'a.pdf', { title: 'x', type: 'virus' }), 400],
    [form('%PDF-' + 'x'.repeat(10 * 1024 * 1024), 'big.pdf'), 413],
  ];
  for (const [body, status] of refused) assert.equal((await ali('POST', D, body)).status, status);
  assert.equal((await ali('POST', `${D}/99/versions`, form())).status, 404);
  assert.deepEqual(fs.readdirSync(uploadDir), []);
  assert.deepEqual((await ali('GET', D)).body, []);
});

test('files are private to the project', async (t) => {
  const { db, client, withProject } = await startApp(t);
  const { ids, ali, sara, other, nawaz, admin } = await withProject();
  await ali('POST', D, form());
  const file = `${D}/versions/1/file`;
  assert.equal((await client()('GET', file)).status, 401);
  assert.equal((await sara('GET', file)).status, 404);
  assert.equal((await other('GET', file)).status, 404);
  assert.equal((await admin('GET', file)).status, 200);
  assert.equal((await nawaz('POST', D, form())).status, 403);

  // Sara's own project does not open Ali's file.
  db.exec("INSERT INTO projects (title, department_id) VALUES ('Two', 1)");
  db.prepare('INSERT INTO project_members (project_id, student_id) VALUES (2, ?)').run(ids.sara);
  assert.equal((await sara('GET', '/projects/2/documents/versions/1/file')).status, 404);
  assert.equal((await sara('POST', '/projects/2/documents/1/versions', form())).status, 404);
});
