import { useState } from 'react';
import { api } from '../api.js';
import { formatMoment, statusNames } from '../format.js';
import { useAction } from '../hooks.js';
import { throwPaper } from '../motion.js';
import { Button, ErrorNote, Field } from './ui.jsx';

export function FeedbackList({ feedback }) {
  if (!feedback.length) return null;
  return (
    <ul aria-label="Supervisor feedback" className="stagger mt-3 max-w-prose space-y-2">
      {feedback.map((entry) => (
        <li key={entry.id} className="rounded-2xl rounded-tl-sm bg-mist px-4 py-3 text-sm">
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
  const action = useAction(async (decision, box) => {
    await api('POST', path, { decision, comment });
    setComment('');
    onDone();
    if (box) throwPaper(box);
  });
  return (
    <div className="mt-4 max-w-prose space-y-3 rounded-2xl bg-mist p-4">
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
        <Button icon="check" disabled={action.busy} onClick={(event) => action.run('approved', event.currentTarget.getBoundingClientRect())}>Approve</Button>
        <Button kind="danger" icon="back" disabled={action.busy} onClick={() => action.run('changes_requested')}>Request changes</Button>
        <Button kind="secondary" disabled={action.busy} onClick={() => action.run('comment')}>Comment only</Button>
      </div>
    </div>
  );
}
