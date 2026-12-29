import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useAction, useLoad } from '../hooks.js';
import { FeedbackList, ReviewForm } from './Review.jsx';
import { Button, ConfirmDialog, Empty, ErrorNote, FormDialog, Loaded, Section, Status, TextButton } from './ui.jsx';

// The list of objectives or milestones of one project.
// fields: (item, errors) => form fields, children: item => its text.
export default function WorkItems({ project, path, title, noun, empty, fields, children }) {
  const { role } = useAuth().user;
  const base = `/projects/${project.id}/${path}`;
  const items = useLoad(base);
  const [open, setOpen] = useState(null);
  const active = project.status === 'active';
  const student = role === 'student' && active;
  const close = (changed) => {
    setOpen(null);
    if (changed === true) items.reload();
  };
  return (
    <Section title={title} actions={student && <Button icon="plus" onClick={() => setOpen({ edit: {} })}>Add {noun}</Button>}>
      <Loaded from={items}>
        {(rows) =>
          rows.length ? (
            <ul className="stagger divide-y divide-line">
              {rows.map((item) => (
                <li key={item.id} className="py-4">
                  <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                    <div className="max-w-prose min-w-0 break-words">{children(item)}</div>
                    <Status value={item.status} />
                  </div>
                  {student && ['draft', 'changes_requested'].includes(item.status) && (
                    <StudentActions item={item} base={base} setOpen={setOpen} reload={items.reload} />
                  )}
                  <FeedbackList feedback={item.feedback} />
                  {role === 'supervisor' && active && item.status === 'submitted' && (
                    <ReviewForm path={`${base}/${item.id}/review`} onDone={items.reload} />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{empty}</Empty>
          )
        }
      </Loaded>
      {open?.edit && <ItemForm item={open.edit} noun={noun} base={base} fields={fields} close={close} />}
      {open?.remove && <DeleteItem item={open.remove} noun={noun} base={base} close={close} />}
    </Section>
  );
}

function StudentActions({ item, base, setOpen, reload }) {
  const submit = useAction(async () => {
    await api('POST', `${base}/${item.id}/submit`);
    reload();
  });
  return (
    <div className="mt-3 text-sm">
      <TextButton icon="send" onClick={submit.run} disabled={submit.busy}>Submit for approval</TextButton>
      <TextButton icon="pencil" onClick={() => setOpen({ edit: item })}>Edit</TextButton>
      <TextButton icon="trash" onClick={() => setOpen({ remove: item })}>Delete</TextButton>
      <ErrorNote error={submit.error} />
    </div>
  );
}

export function ItemForm({ item, noun, base, fields, close }) {
  const action = useAction(async (values) => {
    await (item.id ? api('PUT', `${base}/${item.id}`, values) : api('POST', base, values));
    close(true);
  });
  return (
    <FormDialog title={`${item.id ? 'Edit' : 'Add'} ${noun}`} submitLabel={`Save ${noun}`} action={action} onClose={close}>
      {fields(item, action.fields)}
    </FormDialog>
  );
}

export function DeleteItem({ item, noun, base, close }) {
  const action = useAction(async () => {
    await api('DELETE', `${base}/${item.id}`);
    close(true);
  });
  return (
    <ConfirmDialog title={`Delete ${noun}`} confirmLabel={`Delete ${noun}`} action={action} onClose={close}>
      Delete “{item.title ?? item.text}”? This cannot be undone.
    </ConfirmDialog>
  );
}
