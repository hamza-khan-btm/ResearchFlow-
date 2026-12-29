import { Router } from 'express';
import { z } from 'zod';
import { DOCUMENT_TYPES } from '../constants.js';
import { transaction } from '../db.js';
import { HttpError, parse, parseId, text } from '../lib/http.js';
import { canChange } from '../middleware/project.js';
import { addFeedback, reviewSchema, withFeedback } from '../services/feedback.js';
import { discard, receiveFile } from '../services/uploads.js';

const schema = z.object({ title: text(200), type: z.enum(DOCUMENT_TYPES, 'Choose a type.') });

export function documentRoutes(db, uploadDir) {
  const router = Router();
  const receive = receiveFile(uploadDir);

  // Documents with all versions, newest version first.
  router.get('/', (req, res) => {
    const documents = db
      .prepare('SELECT id, title, type FROM documents WHERE project_id = ? ORDER BY id DESC')
      .all(req.project.id);
    const versions = db
      .prepare(
        `SELECT v.id, v.document_id, v.version, v.original_name, v.size, v.status, v.created_at, u.name AS uploaded_by
         FROM document_versions v JOIN documents d ON d.id = v.document_id JOIN users u ON u.id = v.uploaded_by
         WHERE d.project_id = ? ORDER BY v.version DESC`,
      )
      .all(req.project.id);
    const byDocument = Map.groupBy(withFeedback(db, 'document_version_id', versions), (v) => v.document_id);
    res.json(documents.map((document) => ({ ...document, versions: byDocument.get(document.id) ?? [] })));
  });

  router.post('/', canChange('student'), receive, (req, res) => {
    const id = keepFile(req, () => {
      const input = parse(schema, req.body);
      const { lastInsertRowid } = db
        .prepare('INSERT INTO documents (project_id, title, type) VALUES (?, ?, ?)')
        .run(req.project.id, input.title, input.type);
      addVersion(req, lastInsertRowid);
      return lastInsertRowid;
    });
    res.status(201).json({ id });
  });

  router.post('/:id/versions', canChange('student'), receive, (req, res) => {
    keepFile(req, () => {
      const id = parseId(req.params.id);
      if (!db.prepare('SELECT 1 FROM documents WHERE id = ? AND project_id = ?').get(id, req.project.id)) {
        throw new HttpError(404, 'Not found.');
      }
      addVersion(req, id);
    });
    res.status(204).end();
  });

  router.get('/versions/:id/file', (req, res, next) => {
    const version = findVersion(req);
    res.download(version.stored_name, version.original_name, { root: uploadDir }, (error) => error && next(error));
  });

  router.post('/versions/:id/review', canChange('supervisor'), (req, res) => {
    const input = parse(reviewSchema, req.body);
    transaction(db, () => {
      const version = findVersion(req);
      if (input.decision !== 'comment') {
        if (!version.latest) throw new HttpError(409, 'A newer version was uploaded. Review that one instead.');
        if (version.status !== 'submitted') throw new HttpError(409, 'This version already has a decision.');
        db.prepare('UPDATE document_versions SET status = ? WHERE id = ?').run(input.decision, version.id);
      }
      addFeedback(db, 'document_version_id', version.id, req.user.id, input);
    });
    res.status(204).end();
  });

  function findVersion(req) {
    const version = db
      .prepare(
        `SELECT v.id, v.stored_name, v.original_name, v.status,
           v.version = (SELECT max(version) FROM document_versions WHERE document_id = v.document_id) AS latest
         FROM document_versions v JOIN documents d ON d.id = v.document_id
         WHERE v.id = ? AND d.project_id = ?`,
      )
      .get(parseId(req.params.id), req.project.id);
    if (!version) throw new HttpError(404, 'Not found.');
    return version;
  }

  function addVersion(req, documentId) {
    db.prepare(
      `INSERT INTO document_versions (document_id, version, original_name, stored_name, size, uploaded_by)
       VALUES (:document, (SELECT coalesce(max(version), 0) + 1 FROM document_versions WHERE document_id = :document),
         :name, :stored, :size, :user)`,
    ).run({
      document: documentId,
      name: req.file.originalname.slice(-255),
      stored: req.file.filename,
      size: req.file.size,
      user: req.user.id,
    });
  }

  // The saved file is removed again when its record cannot be written.
  function keepFile(req, write) {
    try {
      return transaction(db, write);
    } catch (error) {
      discard(req.file);
      throw error;
    }
  }

  return router;
}
