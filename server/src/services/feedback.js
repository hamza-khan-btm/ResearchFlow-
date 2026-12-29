import { z } from 'zod';
import { optionalText } from '../lib/http.js';

// 'comment' leaves the status as it is.
export const reviewSchema = z
  .object({
    decision: z.enum(['approved', 'changes_requested', 'comment'], 'Choose a decision.'),
    comment: optionalText(5000),
  })
  .refine((input) => input.decision === 'approved' || input.comment, {
    path: ['comment'],
    message: 'Write a comment so the student knows what to do.',
  });

// column: 'objective_id', 'milestone_id' or 'document_version_id'.
export function addFeedback(db, column, itemId, authorId, { decision, comment }) {
  db.prepare(`INSERT INTO feedback (${column}, author_id, decision, comment) VALUES (?, ?, ?, ?)`).run(
    itemId,
    authorId,
    decision === 'comment' ? null : decision,
    comment,
  );
}

// Adds a feedback list, newest first, to every item. One query for all of them.
export function withFeedback(db, column, items) {
  const rows = db
    .prepare(
      `SELECT f.id, f.${column} AS item_id, f.decision, f.comment, f.created_at, u.name AS author
       FROM feedback f JOIN users u ON u.id = f.author_id
       WHERE f.${column} IN (SELECT value FROM json_each(?)) ORDER BY f.id DESC`,
    )
    .all(JSON.stringify(items.map((item) => item.id)));
  const byItem = Map.groupBy(rows, (row) => row.item_id);
  return items.map((item) => ({
    ...item,
    feedback: (byItem.get(item.id) ?? []).map(({ item_id, ...feedback }) => feedback),
  }));
}
