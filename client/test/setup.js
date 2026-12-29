// Runs the real server in memory, so the pages are tested against the real API.
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { createApp } from '../../server/src/app.js';
import { openDb } from '../../server/src/db.js';
import { hashPassword } from '../../server/src/lib/password.js';

export const PASSWORD = 'correct horse 1';
const passwordHash = await hashPassword(PASSWORD);
const realFetch = globalThis.fetch;

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
HTMLDialogElement.prototype.close ??= function () { this.open = false; };

let server;
afterEach(() => {
  cleanup();
  server?.close();
  server?.closeAllConnections();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

export async function startServer() {
  const db = openDb(':memory:');
  server = createApp({ db }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://localhost:${server.address().port}`;
  let cookie = '';
  vi.stubGlobal('fetch', async (path, options = {}) => {
    const res = await realFetch(origin + path, { ...options, headers: { ...options.headers, cookie } });
    const set = res.headers.getSetCookie()[0];
    if (set) cookie = set.split(';')[0];
    return res;
  });
  const addUser = (role, name, departmentId = null) =>
    Number(
      db
        .prepare('INSERT INTO users (name, email, password_hash, role, department_id) VALUES (?, ?, ?, ?, ?)')
        .run(name, `${name.toLowerCase()}@uni.test`, passwordHash, role, departmentId).lastInsertRowid,
    );
  return { db, addUser };
}

export async function signIn(user, screen, name) {
  await user.type(await screen.findByLabelText('Email'), `${name.toLowerCase()}@uni.test`);
  await user.type(screen.getByLabelText('Password'), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('navigation', { name: 'Main' });
}
