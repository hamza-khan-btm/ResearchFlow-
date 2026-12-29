import { useState } from 'react';
import { api } from '../api.js';
import { formatMoment, statusNames } from '../format.js';
import { useAction } from '../hooks.js';
import { Button, ErrorNote, Field } from './ui.jsx';

export function FeedbackList({ feedback }) {
  if (!feedback.length) return null;
  return (
    <ul aria-label="Supervisor feedback" className="mt-3 max-w-prose space-y-3 border-l-2 border-gold pl-4">
      {feedback.map((entry) => (
        <li key={entry.id} className="text-sm">
          <p className="text-muted">
            {entry.author}, {formatMoment(entry.created_at)}: {entry.decision ? statusNames[entry.decision] : 'Comment'}
          </p>
          {entry.comment && <p className="mt-1 text-base whitespace-pre-wrap break-words">{entry.comment}</p>}
        </li>
      ))}
    </ul>
  );
}

export function ReviewForm({ path, onDone }) {
  const [comment, setComment] = useState('');
  const action = useAction(async (decision) => {
    await api('POST', path, { decision, comment });
    setComment('');
    onDone();
  });
  return (
    <div className="mt-4 max-w-prose space-y-3">
      <Field
        label="Feedback to the student"
        as="textarea"
        rows={3}
        maxLength={5000}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        hint="Needed when you request changes."
        error={action.fields.comment}
      />
      {!action.fields.comment && <ErrorNote error={action.error} />}
      <div className="flex flex-wrap gap-3">
        <Button disabled={action.busy} onClick={() => action.run('approved')}>Approve</Button>
        <Button kind="danger" disabled={action.busy} onClick={() => action.run('changes_requested')}>Request changes</Button>
        <Button kind="secondary" disabled={action.busy} onClick={() => action.run('comment')}>Comment only</Button>
      </div>
    </div>
  );
}
