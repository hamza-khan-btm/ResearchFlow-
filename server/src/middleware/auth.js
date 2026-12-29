import { HttpError } from '../lib/http.js';
import { sessionUser } from '../lib/sessions.js';

export const requireUser = (db) => (req, res, next) => {
  req.user = sessionUser(db, req);
  if (!req.user) throw new HttpError(401, 'Please sign in.');
  next();
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, 'You do not have access to this.');
  next();
};
