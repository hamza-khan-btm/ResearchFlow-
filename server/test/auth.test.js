import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSWORD, startApp } from './helpers.js';

test('sign in, read the current user, sign out', async (t) => {
  const { addUser, client } = await startApp(t);
  addUser('student', 'ali');
  const call = client();
  assert.equal((await call('GET', '/auth/me')).status, 401);
  const res = await call('POST', '/auth/login', { email: ' ALI@uni.test ', password: PASSWORD });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'student');
  assert.equal(res.body.user.password_hash, undefined);
  assert.match(res.headers.getSetCookie()[0], /HttpOnly; SameSite=Strict/);
  assert.equal((await call('GET', '/auth/me')).body.user.name, 'ali');
  assert.equal((await call('POST', '/auth/logout')).status, 204);
  assert.equal((await call('GET', '/auth/me')).status, 401);
});

test('wrong password, unknown email and inactive account get the same answer', async (t) => {
  const { db, addUser, client } = await startApp(t);
  addUser('student', 'ali');
  addUser('student', 'gone');
  db.exec("UPDATE users SET active = 0 WHERE name = 'gone'");
  const call = client();
  const answers = [
    await call('POST', '/auth/login', { email: 'ali@uni.test', password: 'wrong' }),
    await call('POST', '/auth/login', { email: 'nobody@uni.test', password: 'wrong' }),
    await call('POST', '/auth/login', { email: 'gone@uni.test', password: PASSWORD }),
  ];
  for (const res of answers) {
    assert.equal(res.status, 401);
    assert.equal(res.body.error, answers[0].body.error);
  }
});

test('repeated failures are blocked for that email only', async (t) => {
  const { addUser, client, signIn } = await startApp(t);
  addUser('student', 'ali');
  addUser('student', 'sara');
  const call = client();
  for (let i = 0; i < 10; i++) await call('POST', '/auth/login', { email: 'ali@uni.test', password: 'wrong' });
  assert.equal((await call('POST', '/auth/login', { email: 'ali@uni.test', password: PASSWORD })).status, 429);
  await signIn('sara');
});

test('changing the password ends other sessions', async (t) => {
  const { addUser, signIn } = await startApp(t);
  addUser('student', 'ali');
  const here = await signIn('ali');
  const elsewhere = await signIn('ali');
  const wrong = await here('POST', '/auth/password', { current: 'nope', password: 'new password 1' });
  assert.equal(wrong.status, 400);
  assert.ok(wrong.body.fields.current);
  assert.equal((await here('POST', '/auth/password', { current: PASSWORD, password: 'new password 1' })).status, 204);
  assert.equal((await here('GET', '/auth/me')).status, 200);
  assert.equal((await elsewhere('GET', '/auth/me')).status, 401);
});
