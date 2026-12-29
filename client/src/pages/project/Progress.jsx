import { useState } from 'react';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { Button, Empty, Field, FormDialog, Loaded, Section, TextButton } from '../../components/ui.jsx';
import { formatDay, mondayOf } from '../../format.js';
import { useAction, useLoad } from '../../hooks.js';

export default function Progress({ project }) {
  const { user } = useAuth();
  const base = `/projects/${project.id}/progress`;
  const updates = useLoad(base);
  const [editing, setEditing] = useState(null);
  const student = user.role === 'student' && project.status === 'active';
  return (
    <Section title="Weekly updates" actions={student && <Button onClick={() => setEditing({})}>Add weekly update</Button>}>
      <Loaded from={updates}>
        {(rows) =>
          rows.length ? (
            <ul className="divide-y divide-line">
              {rows.map((update) => (
                <li key={update.id} className="py-4">
                  <h3 className="font-semibold">Week of {formatDay(update.week_start)}, {update.author}</h3>
                  <dl className="mt-2 max-w-prose space-y-2">
                    <Part name="Work done">{update.work_done}</Part>
                    <Part name="Blockers">{update.blockers || 'None recorded'}</Part>
                    <Part name="Next steps">{update.next_steps || 'None recorded'}</Part>
                  </dl>
                  {student && update.author_id === user.id && (
                    <p className="mt-3 text-sm"><TextButton onClick={() => setEditing(update)}>Edit</TextButton></p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No weekly updates yet. Each student adds one per week.</Empty>
          )
        }
      </Loaded>
      {editing && (
        <UpdateForm
          update={editing}
          base={base}
          close={(changed) => {
            setEditing(null);
            if (changed === true) updates.reload();
          }}
        />
      )}
    </Section>
  );
}

const Part = ({ name, children }) => (
  <div>
    <dt className="text-sm text-muted">{name}</dt>
    <dd className="whitespace-pre-wrap break-words">{children}</dd>
  </div>
);

function UpdateForm({ update, base, close }) {
  const action = useAction(async (values) => {
    // Any day of the week can be picked; the API wants its Monday.
    const body = { ...values, week_start: mondayOf(new Date(`${values.week_start}T00:00:00`)) };
    await (update.id ? api('PUT', `${base}/${update.id}`, body) : api('POST', base, body));
    close(true);
  });
  return (
    <FormDialog title={update.id ? 'Edit weekly update' : 'Add weekly update'} submitLabel="Save update" action={action} onClose={close}>
      <Field label="Week" name="week_start" type="date" required defaultValue={update.week_start ?? mondayOf(new Date())} hint="Pick any day of the week." error={action.fields.week_start} />
      <Field label="Work done" as="textarea" rows={4} name="work_done" required maxLength={5000} defaultValue={update.work_done} error={action.fields.work_done} />
      <Field label="Blockers" as="textarea" rows={2} name="blockers" maxLength={2000} defaultValue={update.blockers} error={action.fields.blockers} />
      <Field label="Next steps" as="textarea" rows={2} name="next_steps" maxLength={2000} defaultValue={update.next_steps} error={action.fields.next_steps} />
    </FormDialog>
  );
}
