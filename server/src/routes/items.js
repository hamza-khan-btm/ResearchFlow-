import { Router } from 'express';
import { HttpError, parse, parseId } from '../lib/http.js';
import { canChange } from '../middleware/project.js';

const EDITABLE = "status IN ('draft', 'changes_requested')";

// Work items a student writes and a supervisor decides on: objectives and milestones.
// table and columns are fixed names from our own code, never user input.
export function itemRoutes(db, { table, columns, schema, order }) {
  const router = Router();
  const values = (input) => columns.map((column) => input[column]);

  router.get('/', (req, res) => {
    const items = db
      .prepare(`SELECT id, ${columns.join(', ')}, status FROM ${table} WHERE project_id = ? ORDER BY ${order}`)
      .all(req.project.id);
    res.json(items);
  });

  router.post('/', canChange('student'), (req, res) => {
    const input = parse(schema, req.body);
    const { lastInsertRowid } = db
      .prepare(`INSERT INTO ${table} (project_id, ${columns.join(', ')}) VALUES (?${', ?'.repeat(columns.length)})`)
      .run(req.project.id, ...values(input));
    res.status(201).json({ id: lastInsertRowid });
  });

  // The status is part of the WHERE, so a change can never slip in after the supervisor's decision.
  router.put('/:id', canChange('student'), (req, res) => {
    const input = parse(schema, req.body);
    const result = db
      .prepare(`UPDATE ${table} SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND project_id = ? AND ${EDITABLE}`)
      .run(...values(input), parseId(req.params.id), req.project.id);
    finish(req, res, result, 'This is submitted or approved and can no longer be edited.');
  });

  router.delete('/:id', canChange('student'), (req, res) => {
    const result = db
      .prepare(`DELETE FROM ${table} WHERE id = ? AND project_id = ? AND ${EDITABLE}`)
      .run(parseId(req.params.id), req.project.id);
    finish(req, res, result, 'This is submitted or approved and can no longer be deleted.');
  });

  router.post('/:id/submit', canChange('student'), (req, res) => {
    const result = db
      .prepare(`UPDATE ${table} SET status = 'submitted' WHERE id = ? AND project_id = ? AND ${EDITABLE}`)
      .run(parseId(req.params.id), req.project.id);
    finish(req, res, result, 'This has already been submitted.');
  });

  function finish(req, res, result, refusal) {
    if (result.changes) return res.status(204).end();
    const exists = db
      .prepare(`SELECT 1 FROM ${table} WHERE id = ? AND project_id = ?`)
      .get(parseId(req.params.id), req.project.id);
    throw exists ? new HttpError(409, refusal) : new HttpError(404, 'Not found.');
  }

  return router;
}
