import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSWORD, startApp } from './helpers.js';

test('an admin takes an empty system to an assigned project', async (t) => {
  const { addUser, signIn, client } = await startApp(t);
  addUser('admin', 'admin');
  const admin = await signIn('admin');
  const department = (await admin('POST', '/departments', { name: 'Computer Science' })).body.id;
  const person = { name: 'Ali', email: 'ali@uni.test', role: 'student', department_id: String(department), password: PASSWORD };
  const student = (await admin('POST', '/users', person)).body.id;
  const supervisor = (await admin('POST', '/users', { ...person, name: 'Dr N', email: 'n@uni.test', role: 'supervisor' })).body.id;
  const project = await admin('POST', '/projects', {
    title: 'ResearchFlow', department_id: department, supervisor_id: supervisor, student_ids: [student],
  });
  assert.equal(project.status, 201);

  const ali = client();
  const me = await ali('POST', '/auth/login', { email: 'ali@uni.test', password: PASSWORD });
  assert.equal(me.body.user.project_id, project.body.id);
  const opened = await ali('GET', `/projects/${project.body.id}`);
  assert.equal(opened.body.supervisor, 'Dr N');
  assert.deepEqual(opened.body.members.map((m) => m.name), ['Ali']);
});

test('admin endpoints refuse other roles', async (t) => {
  const { addUser, signIn } = await startApp(t);
  addUser('student', 'ali');
  addUser('supervisor', 'nawaz');
  for (const name of ['ali', 'nawaz']) {
    const call = await signIn(name);
    for (const path of ['/users', '/departments']) assert.equal((await call('GET', path)).status, 403);
    for (const path of ['/users', '/departments', '/projects', '/deadlines']) {
      assert.equal((await call('POST', path, {})).status, 403, `${name} ${path}`);
    }
  }
});

test('project visibility and the one-project rule', async (t) => {
  const { db, addUser, signIn } = await startApp(t);
  db.exec("INSERT INTO departments (name) VALUES ('CS')");
  addUser('admin', 'admin');
  const [ali, sara] = [addUser('student', 'ali'), addUser('student', 'sara')];
  const [nawaz] = [addUser('supervisor', 'nawaz'), addUser('supervisor', 'other')];
  const admin = await signIn('admin');
  const base = { title: 'One', department_id: 1, supervisor_id: nawaz, student_ids: [ali] };
  const { id } = (await admin('POST', '/projects', base)).body;

  assert.equal((await (await signIn('nawaz'))('GET', '/projects')).body.length, 1);
  for (const outsider of ['sara', 'other']) {
    const call = await signIn(outsider);
    assert.deepEqual((await call('GET', '/projects')).body, []);
    assert.equal((await call('GET', `/projects/${id}`)).status, 404);
    assert.equal((await call('PUT', `/projects/${id}`, base)).status, 404);
  }

  const second = await admin('POST', '/projects', { ...base, title: 'Two', student_ids: [sara, ali] });
  assert.equal(second.status, 400);
  assert.match(second.body.fields.student_ids, /ali is already/);
  assert.equal((await admin('GET', '/projects')).body.length, 1);
  assert.equal((await admin('POST', '/projects', { ...base, supervisor_id: sara, student_ids: [] })).status, 400);

  const student = await signIn('ali');
  assert.equal((await student('PUT', `/projects/${id}`, { title: 'New', status: 'archived', supervisor_id: null })).status, 204);
  const project = (await student('GET', `/projects/${id}`)).body;
  assert.equal(project.title, 'New');
  assert.equal(project.status, 'active');
  assert.equal(project.supervisor_id, nawaz);
  await admin('PUT', `/projects/${id}`, { ...base, status: 'completed' });
  assert.equal((await student('PUT', `/projects/${id}`, { title: 'Late' })).status, 409);
});

test('account rules', async (t) => {
  const { db, addUser, signIn } = await startApp(t);
  db.exec("INSERT INTO departments (name) VALUES ('CS')");
  const self = addUser('admin', 'admin');
  const ali = addUser('student', 'ali', 1);
  const admin = await signIn('admin');
  const student = await signIn('ali');
  const body = { name: 'Ali', email: 'ali@uni.test', role: 'student', department_id: 1, active: true };

  assert.equal((await admin('POST', '/users', { ...body, password: PASSWORD })).status, 409);
  assert.equal((await admin('DELETE', '/departments/1')).status, 409);
  assert.equal((await admin('PUT', `/users/${self}`, { ...body, email: 'admin@uni.test', role: 'admin', active: false })).status, 409);
  await admin('POST', '/projects', { title: 'One', department_id: 1, student_ids: [ali] });
  assert.equal((await admin('PUT', `/users/${ali}`, { ...body, role: 'admin' })).status, 409);
  assert.equal((await admin('PUT', `/users/${ali}`, { ...body, active: false })).status, 204);
  assert.equal((await student('GET', '/auth/me')).status, 401);
});

test('deadlines reach everyone or one department', async (t) => {
  const { db, addUser, signIn } = await startApp(t);
  db.exec("INSERT INTO departments (name) VALUES ('CS'), ('SE')");
  addUser('admin', 'admin');
  addUser('student', 'ali', 1);
  const admin = await signIn('admin');
  assert.equal((await admin('POST', '/deadlines', { title: 'All', due_date: '2027-02-30' })).status, 400);
  await admin('POST', '/deadlines', { title: 'All', due_date: '2027-02-01', department_id: '' });
  await admin('POST', '/deadlines', { title: 'CS only', due_date: '2027-01-01', department_id: 1 });
  await admin('POST', '/deadlines', { title: 'SE only', due_date: '2027-01-01', department_id: 2 });
  const seen = (await (await signIn('ali'))('GET', '/deadlines')).body;
  assert.deepEqual(seen.map((d) => d.title), ['CS only', 'All']);
});
