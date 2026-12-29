// Usage: npm run create-admin -- "Full Name" name@example.com
// The password is asked for, so it does not end up in the shell history.
import { createInterface } from 'node:readline/promises';
import { z } from 'zod';
import { config } from '../config.js';
import { openDb } from '../db.js';
import { hashPassword } from '../lib/password.js';
import { newPassword } from '../routes/auth.js';

const [name, email] = process.argv.slice(2);
if (!name?.trim() || !z.email().safeParse(email).success) {
  console.error('Usage: npm run create-admin -- "Full Name" name@example.com');
  process.exit(1);
}

const prompt = createInterface({ input: process.stdin, output: process.stdout });
const password = await prompt.question('Password (at least 8 characters, shown while you type): ');
prompt.close();
if (!newPassword.safeParse(password).success) {
  console.error('The password must have 8 to 128 characters.');
  process.exit(1);
}

const db = openDb(config.dbFile);
if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
  console.error('A user with this email already exists.');
  process.exitCode = 1;
} else {
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')").run(
    name.trim(),
    email.toLowerCase(),
    await hashPassword(password),
  );
  console.log(`Admin ${email} created.`);
}
db.close();
