import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import { listProjects } from '../services/projects.js';

const columns = [
  ['Project', 'title'],
  ['Status', 'status'],
  ['Department', 'department'],
  ['Supervisor', 'supervisor'],
  ['Students', 'students'],
  ['Objectives', 'objectives'],
  ['Objectives approved', 'objectives_approved'],
  ['Milestones', 'milestones'],
  ['Milestones approved', 'milestones_approved'],
  ['Milestones overdue', 'milestones_overdue'],
  ['Documents', 'documents'],
  ['Last weekly update', 'last_update_week'],
];

export function reportRoutes(db) {
  const router = Router();
  router.get('/projects', requireRole('admin', 'supervisor'), (req, res) => {
    const projects = listProjects(db, req.user);
    if (req.query.format !== 'csv') return res.json(projects);
    const lines = [columns.map(([heading]) => heading), ...projects.map((p) => columns.map(([, key]) => p[key]))];
    res.attachment('project-report.csv').type('text/csv');
    // The mark at the start makes Excel read the file as UTF-8.
    res.send(`\uFEFF${lines.map((line) => line.map(csvCell).join(',')).join('\r\n')}\r\n`);
  });
  return router;
}

// A leading = + - @ would run as a formula in Excel, so such text gets an apostrophe.
function csvCell(value) {
  let cell = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`;
  return `"${cell.replaceAll('"', '""')}"`;
}
