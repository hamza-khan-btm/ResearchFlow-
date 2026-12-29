import { Router } from 'express';
import { z } from 'zod';
import { HttpError, onConflict, parse, parseId, text } from '../lib/http.js';
import { requireRole } from '../middleware/auth.js';

const schema = z.object({ name: text(100) });
const TAKEN = 'A department with this name already exists.';

export function departmentRoutes(db) {
  const router = Router();
  router.use(requireRole('admin'));

  router.get('/', (req, res) => {
    res.json(
      db
        .prepare(
          `SELECT d.id, d.name,
             (SELECT count(*) FROM users WHERE department_id = d.id) AS users,
             (SELECT count(*) FROM projects WHERE department_id = d.id) AS projects
           FROM departments d ORDER BY d.name`,
        )
        .all(),
    );
  });

  router.post('/', (req, res) => {
    const { name } = parse(schema, req.body);
    const result = onConflict(() => db.prepare('INSERT INTO departments (name) VALUES (?)').run(name), TAKEN, 'name');
    res.status(201).json({ id: result.lastInsertRowid });
  });

  router.put('/:id', (req, res) => {
    const { name } = parse(schema, req.body);
    const id = parseId(req.params.id);
    const result = onConflict(() => db.prepare('UPDATE departments SET name = ? WHERE id = ?').run(name, id), TAKEN, 'name');
    if (!result.changes) throw new HttpError(404, 'Not found.');
    res.status(204).end();
  });

  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const result = onConflict(
      () => db.prepare('DELETE FROM departments WHERE id = ?').run(id),
      'This department still has users or projects.',
    );
    if (!result.changes) throw new HttpError(404, 'Not found.');
    res.status(204).end();
  });

  return router;
}
