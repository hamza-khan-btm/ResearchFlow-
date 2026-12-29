import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDb, transaction } from '../src/db.js';

test('migrations create the schema and enforce its rules', () => {
  const db = openDb(':memory:');
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, 1);
  assert.throws(() => db.exec("INSERT INTO users (name, email, password_hash, role) VALUES ('a', 'a@x.pk', 'h', 'root')"));
  assert.throws(() => db.exec("INSERT INTO projects (title, department_id) VALUES ('p', 99)"));
});

test('a failed transaction leaves nothing behind', () => {
  const db = openDb(':memory:');
  assert.throws(() =>
    transaction(db, () => {
      db.exec("INSERT INTO departments (name) VALUES ('CS')");
      throw new Error('stop');
    }),
  );
  assert.equal(db.prepare('SELECT count(*) AS n FROM departments').get().n, 0);
});
