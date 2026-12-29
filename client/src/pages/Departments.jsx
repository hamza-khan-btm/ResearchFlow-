import { useState } from 'react';
import { api } from '../api.js';
import { Button, ConfirmDialog, Field, FormDialog, Loaded, PageTitle, Table, TextButton } from '../components/ui.jsx';
import { useAction, useLoad } from '../hooks.js';

export default function Departments() {
  const departments = useLoad('/departments');
  const [open, setOpen] = useState(null);
  const close = (changed) => {
    setOpen(null);
    if (changed === true) departments.reload();
  };
  return (
    <>
      <PageTitle actions={<Button icon="plus" onClick={() => setOpen({ edit: {} })}>Add department</Button>}>Departments</PageTitle>
      <Loaded from={departments}>
        {(rows) => (
          <Table
            caption="Departments"
            rows={rows}
            empty="No departments yet. Add the first one to create users and projects."
            columns={[
              ['Name', (d) => d.name],
              ['Users', (d) => d.users],
              ['Projects', (d) => d.projects],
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
      {open?.edit && <DepartmentForm department={open.edit} close={close} />}
      {open?.remove && <DeleteDepartment department={open.remove} close={close} />}
    </>
  );
}

function DepartmentForm({ department, close }) {
  const action = useAction(async (values) => {
    await (department.id ? api('PUT', `/departments/${department.id}`, values) : api('POST', '/departments', values));
    close(true);
  });
  return (
    <FormDialog title={department.id ? 'Edit department' : 'Add department'} submitLabel="Save department" action={action} onClose={close}>
      <Field label="Name" name="name" required maxLength={100} defaultValue={department.name} error={action.fields.name} />
    </FormDialog>
  );
}

function DeleteDepartment({ department, close }) {
  const action = useAction(async () => {
    await api('DELETE', `/departments/${department.id}`);
    close(true);
  });
  return (
    <ConfirmDialog title="Delete department" confirmLabel="Delete department" action={action} onClose={close}>
      Delete {department.name}? Deadlines set only for it are deleted too.
    </ConfirmDialog>
  );
}
