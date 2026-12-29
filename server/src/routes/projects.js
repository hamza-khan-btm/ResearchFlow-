import { Router } from 'express';
import { z } from 'zod';
import { PROJECT_STATUSES } from '../constants.js';
import { transaction } from '../db.js';
import { HttpError, id, optionalId, optionalText, parse, text } from '../lib/http.js';
import { requireRole } from '../middleware/auth.js';
import { canChange, loadProject } from '../middleware/project.js';
import { listProjects, projectMembers } from '../services/projects.js';
import { documentRoutes } from './documents.js';
import { experimentRoutes } from './experiments.js';
import { milestoneRoutes } from './milestones.js';
import { objectiveRoutes } from './objectives.js';
import { progressRoutes } from './progress.js';

const studentSchema = z.object({ title: text(200), description: optionalText(5000) });
const adminSchema = studentSchema.extend({
  department_id: id,
  supervisor_id: optionalId,
  student_ids: z.array(id).max(10, 'A group can have at most 10 students.').default([]),
  status: z.enum(PROJECT_STATUSES).default('active'),
});

export function projectRoutes(db, uploadDir) {
  const router = Router();

  router.get('/', (req, res) => res.json(listProjects(db, req.user)));

  router.post('/', requireRole('admin'), (req, res) => {
    const input = parse(adminSchema, req.body);
    const projectId = transaction(db, () => {
      checkPeople(input, null);
      const { lastInsertRowid } = db
        .prepare('INSERT INTO projects (title, description, status, department_id, supervisor_id) VALUES (?, ?, ?, ?, ?)')
        .run(input.title, input.description, input.status, input.department_id, input.supervisor_id);
      saveMembers(lastInsertRowid, input.student_ids);
      return lastInsertRowid;
    });
    res.status(201).json({ id: projectId });
  });

  const one = Router({ mergeParams: true });
  router.use('/:projectId', loadProject(db), one);

  one.get('/', (req, res) => {
    res.json({ ...req.project, members: projectMembers(db, req.project.id) });
  });

  one.put('/', (req, res, next) => (req.user.role === 'admin' ? next() : canChange('student')(req, res, next)), (req, res) => {
    if (req.user.role === 'student') {
      const input = parse(studentSchema, req.body);
      db.prepare('UPDATE projects SET title = ?, description = ? WHERE id = ?').run(input.title, input.description, req.project.id);
    } else {
      const input = parse(adminSchema, req.body);
      transaction(db, () => {
        checkPeople(input, req.project);
        db.prepare(
          'UPDATE projects SET title = ?, description = ?, status = ?, department_id = ?, supervisor_id = ? WHERE id = ?',
        ).run(input.title, input.description, input.status, input.department_id, input.supervisor_id, req.project.id);
        saveMembers(req.project.id, input.student_ids);
      });
    }
    res.status(204).end();
  });

  one.use('/objectives', objectiveRoutes(db));
  one.use('/milestones', milestoneRoutes(db));
  one.use('/documents', documentRoutes(db, uploadDir));
  one.use('/progress', progressRoutes(db));
  one.use('/experiments', experimentRoutes(db));

  // People already on the project may stay, even if their account was deactivated later.
  function checkPeople(input, project) {
    const refuse = (field, message) => {
      throw new HttpError(400, message, { [field]: message });
    };
    if (!db.prepare('SELECT 1 FROM departments WHERE id = ?').get(input.department_id)) {
      refuse('department_id', 'This department does not exist.');
    }
    const activeUser = db.prepare('SELECT name FROM users WHERE id = ? AND role = ? AND active = 1');
    if (input.supervisor_id && input.supervisor_id !== project?.supervisor_id && !activeUser.get(input.supervisor_id, 'supervisor')) {
      refuse('supervisor_id', 'Choose an active supervisor.');
    }
    const membership = db.prepare('SELECT project_id FROM project_members WHERE student_id = ?');
    for (const studentId of input.student_ids) {
      const current = membership.get(studentId)?.project_id;
      if (project && current === project.id) continue;
      const student = activeUser.get(studentId, 'student');
      if (!student) refuse('student_ids', 'Choose active students only.');
      if (current) refuse('student_ids', `${student.name} is already in another project.`);
    }
  }

  function saveMembers(projectId, studentIds) {
    db.prepare('DELETE FROM project_members WHERE project_id = ?').run(projectId);
    const add = db.prepare('INSERT INTO project_members (project_id, student_id) VALUES (?, ?)');
    for (const studentId of new Set(studentIds)) add.run(projectId, studentId);
  }

  return router;
}
