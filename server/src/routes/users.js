import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../constants.js';
import { transaction } from '../db.js';
import { HttpError, onConflict, optionalId, parse, parseId, text } from '../lib/http.js';
import { hashPassword } from '../lib/password.js';
import { endAllSessions } from '../lib/sessions.js';
import { requireRole } from '../middleware/auth.js';
import { newPassword } from './auth.js';

const createSchema = z.object({
  name: text(100),
  email: z.string({ error: 'Required.' }).trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address.')),
  role: z.enum(ROLES, 'Choose a role.'),
  department_id: optionalId,
  password: newPassword,
});
const updateSchema = createSchema.extend({
  active: z.boolean(),
  // Empty keeps the current password.
  password: z.union([z.literal(''), newPassword], 'Use 8 to 128 characters.').default(''),
});

const TAKEN = 'This email is already in use, or the department does not exist.';

export function userRoutes(db) {
  const router = Router();
  router.use(requireRole('admin'));

  router.get('/', (req, res) => {
    res.json(
      db
        .prepare(
          `SELECT u.id, u.name, u.email, u.role, u.active, u.department_id, d.name AS department, m.project_id
           FROM users u
           LEFT JOIN departments d ON d.id = u.department_id
           LEFT JOIN project_members m ON m.student_id = u.id
           ORDER BY u.name`,
        )
        .all()
        .map((user) => ({ ...user, active: Boolean(user.active) })),
    );
  });

  router.post('/', async (req, res) => {
    const input = parse(createSchema, req.body);
    const hash = await hashPassword(input.password);
    const result = onConflict(
      () =>
        db
          .prepare('INSERT INTO users (name, email, role, department_id, password_hash) VALUES (?, ?, ?, ?, ?)')
          .run(input.name, input.email, input.role, input.department_id, hash),
      TAKEN,
      'email',
    );
    res.status(201).json({ id: result.lastInsertRowid });
  });

  router.put('/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const input = parse(updateSchema, req.body);
    const hash = input.password && (await hashPassword(input.password));
    transaction(db, () => {
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(id);
      if (!user) throw new HttpError(404, 'Not found.');
      if (id === req.user.id && (!input.active || input.role !== 'admin')) {
        throw new HttpError(409, 'You cannot deactivate your own account or remove your own admin role.');
      }
      const onProject = db
        .prepare('SELECT 1 FROM project_members WHERE student_id = :id UNION ALL SELECT 1 FROM projects WHERE supervisor_id = :id')
        .get({ id });
      if (input.role !== user.role && onProject) {
        const message = 'Remove this person from their projects before changing the role.';
        throw new HttpError(409, message, { role: message });
      }
      onConflict(
        () =>
          db
            .prepare('UPDATE users SET name = ?, email = ?, role = ?, department_id = ?, active = ? WHERE id = ?')
            .run(input.name, input.email, input.role, input.department_id, Number(input.active), id),
        TAKEN,
        'email',
      );
      if (hash) db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, id);
      if ((hash && id !== req.user.id) || !input.active) endAllSessions(db, id);
    });
    res.status(204).end();
  });

  return router;
}
