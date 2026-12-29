import { HttpError, parseId } from '../lib/http.js';
import { findProject } from '../services/projects.js';

// Loads the project from the URL. Someone else's project looks like a missing one.
export const loadProject = (db) => (req, res, next) => {
  req.project = findProject(db, req.user, parseId(req.params.projectId));
  if (!req.project) throw new HttpError(404, 'Project not found.');
  next();
};

// Changes by this role, and only while the project is active.
export const canChange = (role) => (req, res, next) => {
  if (req.user.role !== role) throw new HttpError(403, 'You do not have access to this.');
  if (req.project.status !== 'active') throw new HttpError(409, 'This project is closed and can no longer be changed.');
  next();
};
