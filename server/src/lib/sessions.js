import { createHash, randomBytes } from 'node:crypto';
import { config } from '../config.js';

const COOKIE = 'rf_session';
const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: config.production, path: '/' };

// Only a hash is stored, so a copied database cannot be used to sign in.
const hash = (token) => createHash('sha256').update(token).digest('hex');

function readToken(req) {
  const pair = (req.headers.cookie ?? '').split('; ').find((part) => part.startsWith(`${COOKIE}=`));
  return pair?.slice(COOKIE.length + 1);
}

export function startSession(db, res, userId) {
  const token = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    hash(token),
    userId,
    Date.now() + LIFETIME_MS,
  );
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: LIFETIME_MS });
}

export function endSession(db, req, res) {
  const token = readToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash(token));
  res.clearCookie(COOKIE, cookieOptions);
}

export function endAllSessions(db, userId) {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export function sessionUser(db, req) {
  const token = readToken(req);
  if (!token) return undefined;
  return db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.department_id
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
    )
    .get(hash(token), Date.now());
}
