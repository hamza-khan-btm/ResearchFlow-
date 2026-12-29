import { useState } from 'react';
import { api } from '../api.js';
import { Button, ConfirmDialog, Field, FormDialog, Loaded, PageTitle, Table, TextButton } from '../components/ui.jsx';
import { formatDay } from '../format.js';
import { useAction, useLoad } from '../hooks.js';

export default function Deadlines() {
  const deadlines = useLoad('/deadlines');
  const [open, setOpen] = useState(null);
  const close = (changed) => {
    setOpen(null);
    if (changed === true) deadlines.reload();
  };
  return (
    <>
      <PageTitle actions={<Button icon="plus" onClick={() => setOpen({ edit: {} })}>Add deadline</Button>}>Deadlines</PageTitle>
      <Loaded from={deadlines}>
        {(rows) => (
          <Table
            caption="Deadlines"
            rows={rows}
            empty="No deadlines yet. Students and supervisors see them on their dashboard once added."
            columns={[
              ['Date', (d) => formatDay(d.due_date)],
              ['Title', (d) => d.title],
              ['Applies to', (d) => d.department ?? 'All departments'],
              ['Actions', (d) => (
                <>
                  <TextButton icon="pencil" onClick={() => setOpen({ edit: d })}>Edit</TextButton>
                  <TextButton icon="trash" onClick={() => setOpen({ remove: d })}>Delete</TextButton>
                </>
              )],
            ]}
          />
        )}
      </Loaded>
      {open?.edit && <DeadlineForm deadline={open.edit} close={close} />}
      {open?.remove && <DeleteDeadline deadline={open.remove} close={close} />}
    </>
  );
}

function DeadlineForm({ deadline, close }) {
  const departments = useLoad('/departments');
  const action = useAction(async (values) => {
    await (deadline.id ? api('PUT', `/deadlines/${deadline.id}`, values) : api('POST', '/deadlines', values));
    close(true);
  });
  return (
    <FormDialog title={deadline.id ? 'Edit deadline' : 'Add deadline'} submitLabel="Save deadline" action={action} onClose={close}>
      <Field label="Title" name="title" required maxLength={200} defaultValue={deadline.title} error={action.fields.title} />
      <Field label="Date" name="due_date" type="date" required defaultValue={deadline.due_date} error={action.fields.due_date} />
      <Loaded from={departments}>
        {(rows) => (
          <Field label="Applies to" as="select" name="department_id" defaultValue={deadline.department_id ?? ''} error={action.fields.department_id}>
            <option value="">All departments</option>
            {rows.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Field>
        )}
      </Loaded>
    </FormDialog>
  );
}

function DeleteDeadline({ deadline, close }) {
  const action = useAction(async () => {
    await api('DELETE', `/deadlines/${deadline.id}`);
    close(true);
  });
  return (
    <ConfirmDialog title="Delete deadline" confirmLabel="Delete deadline" action={action} onClose={close}>
      Delete {deadline.title}?
    </ConfirmDialog>
  );
}
