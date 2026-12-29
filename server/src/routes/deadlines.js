import { Router } from 'express';
import { z } from 'zod';
import { date, HttpError, onConflict, optionalId, parse, parseId, text } from '../lib/http.js';
import { requireRole } from '../middleware/auth.js';
import { listDeadlines } from '../services/deadlines.js';

const schema = z.object({ title: text(200), due_date: date, department_id: optionalId });
const NO_DEPARTMENT = 'This department does not exist.';

export function deadlineRoutes(db) {
  const router = Router();

  router.get('/', (req, res) => res.json(listDeadlines(db, req.user)));

  router.use(requireRole('admin'));

  router.post('/', (req, res) => {
    const input = parse(schema, req.body);
    const result = onConflict(
      () =>
        db
          .prepare('INSERT INTO deadlines (title, due_date, department_id) VALUES (?, ?, ?)')
          .run(input.title, input.due_date, input.department_id),
      NO_DEPARTMENT,
      'department_id',
    );
    res.status(201).json({ id: result.lastInsertRowid });
  });

  router.put('/:id', (req, res) => {
    const input = parse(schema, req.body);
    const id = parseId(req.params.id);
    const result = onConflict(
      () =>
        db
          .prepare('UPDATE deadlines SET title = ?, due_date = ?, department_id = ? WHERE id = ?')
          .run(input.title, input.due_date, input.department_id, id),
      NO_DEPARTMENT,
      'department_id',
    );
    if (!result.changes) throw new HttpError(404, 'Not found.');
    res.status(204).end();
  });

  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM deadlines WHERE id = ?').run(parseId(req.params.id));
    if (!result.changes) throw new HttpError(404, 'Not found.');
    res.status(204).end();
  });

  return router;
}
