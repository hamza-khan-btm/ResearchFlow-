import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from './helpers.js';

const M = '/projects/1/milestones';

test('milestone: plan, submit, approve, counted in the project list', async (t) => {
  const { withProject } = await startApp(t);
  const { ali, sara, nawaz } = await withProject();
  assert.equal((await ali('POST', M, { title: 'Design', due_date: 'soon' })).status, 400);
  await ali('POST', M, { title: 'Later', due_date: '2999-01-01' });
  await ali('POST', M, { title: 'Late', due_date: '2020-01-01', description: 'ERD' });
  await ali('POST', M, { title: 'Late but done', due_date: '2020-01-02' });
  await ali('POST', `${M}/3/submit`);
  assert.equal((await sara('GET', M)).status, 404);
  assert.equal((await nawaz('POST', `${M}/3/review`, { decision: 'approved', comment: 'Good' })).status, 204);

  const milestones = (await ali('GET', M)).body;
  assert.deepEqual(milestones.map((m) => m.title), ['Late', 'Late but done', 'Later']);
  assert.equal(milestones[1].feedback[0].comment, 'Good');
  const [project] = (await nawaz('GET', '/projects')).body;
  assert.deepEqual(
    [project.milestones, project.milestones_approved, project.milestones_overdue],
    [3, 1, 1],
  );
});
