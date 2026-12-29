import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { HttpError, parse } from '../lib/http.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { endAllSessions, endSession, startSession } from '../lib/sessions.js';
import { requireUser } from '../middleware/auth.js';

const loginSchema = z.object({
  email: z.string({ error: 'Required.' }).trim().toLowerCase().min(1, 'Required.').max(254),
  password: z.string({ error: 'Required.' }).min(1, 'Required.').max(128),
});

export const newPassword = z
  .string({ error: 'Required.' })
  .min(8, 'Use at least 8 characters.')
  .max(128, 'Use at most 128 characters.');

const passwordSchema = z.object({ current: z.string({ error: 'Required.' }).max(128), password: newPassword });

// Same work for an unknown email, so response time does not reveal who has an account.
const unknownUserHash = await hashPassword('no such user');

export function authRoutes(db) {
  const router = Router();

  // Per address and email: a whole campus can share one address.
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email).trim().toLowerCase()}`,
    handler: (req, res) =>
      res.status(429).json({ error: 'Too many failed attempts. Please wait 15 minutes and try again.' }),
  });

  router.post('/login', loginLimit, async (req, res) => {
    const input = parse(loginSchema, req.body);
    const row = db.prepare('SELECT id, password_hash, active FROM users WHERE email = ?').get(input.email);
    const matches = await verifyPassword(input.password, row?.password_hash ?? unknownUserHash);
    if (!row || !matches || !row.active) throw new HttpError(401, 'The email or password is not correct.');
    startSession(db, res, row.id);
    res.json({ user: publicUser(db, row.id) });
  });

  router.post('/logout', (req, res) => {
    endSession(db, req, res);
    res.status(204).end();
  });

  router.get('/me', requireUser(db), (req, res) => {
    res.json({ user: publicUser(db, req.user.id) });
  });

  router.post('/password', requireUser(db), async (req, res) => {
    const input = parse(passwordSchema, req.body);
    const { password_hash } = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!(await verifyPassword(input.current, password_hash))) {
      throw new HttpError(400, 'Please check the highlighted fields.', { current: 'This is not your current password.' });
    }
    const hash = await hashPassword(input.password);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user.id);
    endAllSessions(db, req.user.id);
    startSession(db, res, req.user.id);
    res.status(204).end();
  });

  return router;
}

function publicUser(db, userId) {
  return db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, d.name AS department, m.project_id
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN project_members m ON m.student_id = u.id
       WHERE u.id = ?`,
    )
    .get(userId);
}
