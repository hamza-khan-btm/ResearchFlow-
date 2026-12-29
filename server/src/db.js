import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const migrationsDir = path.join(import.meta.dirname, 'migrations');

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  migrate(db);
  return db;
}

// Files run once, in name order. PRAGMA user_version holds the number of the last one.
function migrate(db) {
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    const number = parseInt(file, 10);
    transaction(db, () => {
      if (db.prepare('PRAGMA user_version').get().user_version >= number) return;
      db.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
      db.exec(`PRAGMA user_version = ${number}`);
    });
  }
}

// fn must be synchronous.
export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
}
