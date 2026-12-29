import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';

export const PASSWORD = 'correct horse 1';
const passwordHash = await hashPassword(PASSWORD);

export async function startApp(t) {
  const db = openDb(':memory:');
  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'researchflow-'));
  const server = createApp({ db, uploadDir }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => {
    server.close();
    server.closeAllConnections();
    db.close();
    fs.rmSync(uploadDir, { recursive: true, force: true });
  });
  const base = `http://localhost:${server.address().port}/api`;

  function client() {
    let cookie = '';
    return async function call(method, path, body) {
      const form = body instanceof FormData;
      const res = await fetch(base + path, {
        method,
        headers: { cookie, ...(body && !form && { 'content-type': 'application/json' }) },
        body: form ? body : body && JSON.stringify(body),
      });
      const set = res.headers.getSetCookie()[0];
      if (set) cookie = set.split(';')[0];
      const type = res.headers.get('content-type') ?? '';
      return { status: res.status, headers: res.headers, body: type.includes('json') ? await res.json() : await res.text() };
    };
  }

  function addUser(role, name, departmentId = null) {
    const email = `${name}@uni.test`;
    const { lastInsertRowid } = db
      .prepare('INSERT INTO users (name, email, password_hash, role, department_id) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, passwordHash, role, departmentId);
    return Number(lastInsertRowid);
  }

  async function signIn(name) {
    const call = client();
    const res = await call('POST', '/auth/login', { email: `${name}@uni.test`, password: PASSWORD });
    if (res.status !== 200) throw new Error(`sign-in failed: ${res.status}`);
    return call;
  }

  // A project with student ali and supervisor nawaz; sara and other are outsiders.
  async function withProject() {
    db.exec("INSERT INTO departments (name) VALUES ('CS')");
    const ids = {};
    for (const [role, name] of [['student', 'ali'], ['student', 'sara'], ['supervisor', 'nawaz'], ['supervisor', 'other'], ['admin', 'admin']]) {
      ids[name] = addUser(role, name, 1);
    }
    db.prepare('INSERT INTO projects (title, department_id, supervisor_id) VALUES (?, 1, ?)').run('One', ids.nawaz);
    db.prepare('INSERT INTO project_members (project_id, student_id) VALUES (1, ?)').run(ids.ali);
    const people = {};
    await Promise.all(Object.keys(ids).map(async (name) => (people[name] = await signIn(name))));
    return { ids, ...people };
  }

  return { db, uploadDir, client, addUser, signIn, withProject };
}
