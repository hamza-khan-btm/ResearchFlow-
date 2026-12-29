import { Router } from 'express';
import { z } from 'zod';
import { date, HttpError, onConflict, optionalText, parse, parseId, text } from '../lib/http.js';
import { canChange } from '../middleware/project.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const schema = z.object({
  week_start: date
    .refine((day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 1, 'A week starts on a Monday.')
    // One day of room: the student's clock can be ahead of the server's.
    .refine((day) => Date.parse(`${day}T00:00:00Z`) <= Date.now() + DAY_MS, 'This week has not started yet.'),
  work_done: text(5000),
  blockers: optionalText(2000),
  next_steps: optionalText(2000),
});
const TAKEN = 'You already have an update for this week. Edit that one instead.';

export function progressRoutes(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(
      db
        .prepare(
          `SELECT pu.id, pu.week_start, pu.work_done, pu.blockers, pu.next_steps, pu.author_id, u.name AS author
           FROM progress_updates pu JOIN users u ON u.id = pu.author_id
           WHERE pu.project_id = ? ORDER BY pu.week_start DESC, u.name`,
        )
        .all(req.project.id),
    );
  });

  router.post('/', canChange('student'), (req, res) => {
    const input = parse(schema, req.body);
    const result = onConflict(
      () =>
        db
          .prepare(
            `INSERT INTO progress_updates (project_id, author_id, week_start, work_done, blockers, next_steps)
             VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(req.project.id, req.user.id, input.week_start, input.work_done, input.blockers, input.next_steps),
      TAKEN,
      'week_start',
    );
    res.status(201).json({ id: result.lastInsertRowid });
  });

  // Students edit their own updates only.
  router.put('/:id', canChange('student'), (req, res) => {
    const input = parse(schema, req.body);
    const id = parseId(req.params.id);
    const result = onConflict(
      () =>
        db
          .prepare(
            `UPDATE progress_updates SET week_start = ?, work_done = ?, blockers = ?, next_steps = ?
             WHERE id = ? AND project_id = ? AND author_id = ?`,
          )
          .run(input.week_start, input.work_done, input.blockers, input.next_steps, id, req.project.id, req.user.id),
      TAKEN,
      'week_start',
    );
    if (!result.changes) throw new HttpError(404, 'Not found.');
    res.status(204).end();
  });

  return router;
}
