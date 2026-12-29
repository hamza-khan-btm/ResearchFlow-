// Runs the real server in memory, so the pages are tested against the real API.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
let uploadDir;
afterEach(() => {
  cleanup();
  server?.close();
  server?.closeAllConnections();
  if (uploadDir) fs.rmSync(uploadDir, { recursive: true, force: true });
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

export async function startServer() {
  const db = openDb(':memory:');
  uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'researchflow-'));
  server = createApp({ db, uploadDir }).listen(0);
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
  // A project with student Ali and supervisor Nawaz.
  const addProject = () => {
    db.exec("INSERT INTO departments (name) VALUES ('Computer Science')");
    const [student, supervisor] = [addUser('student', 'Ali', 1), addUser('supervisor', 'Nawaz', 1)];
    db.prepare("INSERT INTO projects (title, department_id, supervisor_id) VALUES ('ResearchFlow', 1, ?)").run(supervisor);
    db.prepare('INSERT INTO project_members (project_id, student_id) VALUES (1, ?)').run(student);
  };
  return { db, addUser, addProject };
}

export async function signIn(user, screen, name) {
  await user.type(await screen.findByLabelText('Email'), `${name.toLowerCase()}@uni.test`);
  await user.type(screen.getByLabelText('Password'), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('navigation', { name: 'Main' });
}
