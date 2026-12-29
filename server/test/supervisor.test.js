import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from './helpers.js';

const O = '/projects/1/objectives';

test('request changes, submit again, approve', async (t) => {
  const { withProject } = await startApp(t);
  const { ali, nawaz } = await withProject();
  await ali('POST', O, { text: 'Goal' });
  assert.equal((await nawaz('POST', `${O}/1/review`, { decision: 'approved' })).status, 409, 'a draft cannot be approved');
  await ali('POST', `${O}/1/submit`);

  const silent = await nawaz('POST', `${O}/1/review`, { decision: 'changes_requested' });
  assert.equal(silent.status, 400);
  assert.ok(silent.body.fields.comment);
  assert.equal((await nawaz('POST', `${O}/1/review`, { decision: 'changes_requested', comment: 'Too wide' })).status, 204);
  assert.equal((await ali('PUT', `${O}/1`, { text: 'Smaller goal' })).status, 204);
  await ali('POST', `${O}/1/submit`);
  assert.equal((await nawaz('POST', `${O}/1/review`, { decision: 'comment', comment: 'Reading it' })).status, 204);
  assert.equal((await nawaz('POST', `${O}/1/review`, { decision: 'approved' })).status, 204);
  assert.equal((await nawaz('POST', `${O}/1/review`, { decision: 'approved' })).status, 409, 'a second decision is refused');

  const [objective] = (await ali('GET', O)).body;
  assert.equal(objective.status, 'approved');
  assert.deepEqual(objective.feedback.map((f) => f.decision), ['approved', null, 'changes_requested']);
  assert.equal(objective.feedback[2].comment, 'Too wide');
  assert.equal(objective.feedback[2].author, 'nawaz');
});

test('only the assigned supervisor reviews', async (t) => {
  const { withProject } = await startApp(t);
  const { ali, other, admin } = await withProject();
  await ali('POST', O, { text: 'Goal' });
  await ali('POST', `${O}/1/submit`);
  const approve = { decision: 'approved' };
  assert.equal((await ali('POST', `${O}/1/review`, approve)).status, 403);
  assert.equal((await admin('POST', `${O}/1/review`, approve)).status, 403);
  assert.equal((await other('POST', `${O}/1/review`, approve)).status, 404);
  assert.equal((await ali('GET', O)).body[0].status, 'submitted');
});
