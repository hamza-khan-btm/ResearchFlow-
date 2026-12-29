import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { errorHandler, HttpError } from './lib/http.js';
import { requireUser } from './middleware/auth.js';
import { authRoutes } from './routes/auth.js';
import { deadlineRoutes } from './routes/deadlines.js';
import { departmentRoutes } from './routes/departments.js';
import { projectRoutes } from './routes/projects.js';
import { reportRoutes } from './routes/reports.js';
import { userRoutes } from './routes/users.js';
import { dashboardFor } from './services/dashboard.js';

const clientDir = path.join(import.meta.dirname, '../../client/dist');

export function createApp({ db, uploadDir }) {
  const app = express();
  app.set('trust proxy', config.trustProxy);
  app.use(helmet());

  const api = express.Router();
  api.use(express.json({ limit: '100kb' }));
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.get('/health', (req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ ok: true });
  });
  api.use('/auth', authRoutes(db));

  // Everything below needs a signed-in user.
  api.use(requireUser(db));
  api.use('/users', userRoutes(db));
  api.use('/departments', departmentRoutes(db));
  api.use('/deadlines', deadlineRoutes(db));
  api.use('/reports', reportRoutes(db));
  api.get('/dashboard', (req, res) => res.json(dashboardFor(db, req.user)));
  api.use('/projects', projectRoutes(db, uploadDir));
  api.use(() => {
    throw new HttpError(404, 'Not found.');
  });
  app.use('/api', api);

  if (fs.existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: clientDir }));
  }

  app.use(errorHandler);
  return app;
}
