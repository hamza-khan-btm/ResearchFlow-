import { Router } from 'express';
import { z } from 'zod';
import { date, HttpError, notFuture, optionalText, parse, parseId, text } from '../lib/http.js';
import { canChange } from '../middleware/project.js';

const schema = z.object({
  title: text(200),
  performed_on: date.refine(notFuture, 'This date is in the future.'),
  method: text(5000),
  result: optionalText(5000),
  conclusion: optionalText(2000),
});

export function experimentRoutes(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(
      db
        .prepare(
          `SELECT e.id, e.title, e.performed_on, e.method, e.result, e.conclusion, e.author_id, u.name AS author
           FROM experiments e JOIN users u ON u.id = e.author_id
           WHERE e.project_id = ? ORDER BY e.performed_on DESC, e.id DESC`,
        )
        .all(req.project.id),
    );
  });

  router.post('/', canChange('student'), (req, res) => {
    const input = parse(schema, req.body);
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO experiments (project_id, author_id, title, performed_on, method, result, conclusion)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(req.project.id, req.user.id, input.title, input.performed_on, input.method, input.result, input.conclusion);
    res.status(201).json({ id: lastInsertRowid });
  });

  // Students change their own records only.
  router.put('/:id', canChange('student'), (req, res) => {
    const input = parse(schema, req.body);
    const { changes } = db
      .prepare(
        `UPDATE experiments SET title = ?, performed_on = ?, method = ?, result = ?, conclusion = ?
         WHERE id = ? AND project_id = ? AND author_id = ?`,
      )
      .run(
        input.title, input.performed_on, input.method, input.result, input.conclusion,
        parseId(req.params.id), req.project.id, req.user.id,
      );
    if (!changes) throw new HttpError(404, 'Not found.');
    res.status(204).end();
  });

  router.delete('/:id', canChange('student'), (req, res) => {
    const { changes } = db
      .prepare('DELETE FROM experiments WHERE id = ? AND project_id = ? AND author_id = ?')
      .run(parseId(req.params.id), req.project.id, req.user.id);
    if (!changes) throw new HttpError(404, 'Not found.');
    res.status(204).end();
  });

  return router;
}
