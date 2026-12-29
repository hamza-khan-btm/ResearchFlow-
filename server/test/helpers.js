import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';

export const PASSWORD = 'correct horse 1';
const passwordHash = await hashPassword(PASSWORD);

export async function startApp(t) {
  const db = openDb(':memory:');
  const server = createApp({ db }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => {
    server.close();
    server.closeAllConnections();
    db.close();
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

  return { db, client, addUser, signIn };
}
