import { useState } from 'react';
import { api } from '../api.js';
import { Person } from '../components/art.jsx';
import { Button, Field, FormDialog, Loaded, PageTitle, Table, TextButton } from '../components/ui.jsx';
import { roleNames } from '../format.js';
import { useAction, useLoad } from '../hooks.js';

export default function Users() {
  const users = useLoad('/users');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [editing, setEditing] = useState(null);
  const close = (changed) => {
    setEditing(null);
    if (changed === true) users.reload();
  };
  const matches = (user) =>
    (!role || user.role === role) && `${user.name} ${user.email}`.toLowerCase().includes(search.trim().toLowerCase());
  return (
    <>
      <PageTitle actions={<Button icon="plus" onClick={() => setEditing({})}>Add user</Button>}>Users</PageTitle>
      <div className="mb-4 grid max-w-xl gap-4 sm:grid-cols-2">
        <Field label="Search by name or email" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Field label="Role" as="select" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          {Object.entries(roleNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </Field>
      </div>
      <Loaded from={users}>
        {(rows) => (
          <Table
            caption="Users"
            rows={rows.filter(matches)}
            empty="No users match this search."
            columns={[
              ['Name', (u) => <Person name={u.name} />],
              ['Email', (u) => u.email],
              ['Role', (u) => roleNames[u.role]],
              ['Department', (u) => u.department ?? 'Not set'],
              ['Account', (u) => (u.active ? 'Active' : 'Deactivated')],
              ['Actions', (u) => <TextButton icon="pencil" onClick={() => setEditing(u)}>Edit</TextButton>],
            ]}
          />
        )}
      </Loaded>
      {editing && <UserForm user={editing} close={close} />}
    </>
  );
}

function UserForm({ user, close }) {
  const departments = useLoad('/departments');
  const action = useAction(async (values) => {
    if (user.id) await api('PUT', `/users/${user.id}`, { ...values, active: values.active === 'yes' });
    else await api('POST', '/users', values);
    close(true);
  });
  return (
    <FormDialog title={user.id ? 'Edit user' : 'Add user'} submitLabel="Save user" action={action} onClose={close}>
      <Field label="Full name" name="name" required maxLength={100} defaultValue={user.name} error={action.fields.name} />
      <Field label="Email" name="email" type="email" required defaultValue={user.email} error={action.fields.email} />
      <Field label="Role" as="select" name="role" defaultValue={user.role ?? 'student'} error={action.fields.role}>
        {Object.entries(roleNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </Field>
      <Loaded from={departments}>
        {(rows) => (
          <Field label="Department" as="select" name="department_id" defaultValue={user.department_id ?? ''} error={action.fields.department_id}>
            <option value="">Not set</option>
            {rows.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Field>
        )}
      </Loaded>
      <Field
        label={user.id ? 'New password' : 'First password'}
        name="password"
        type="password"
        autoComplete="new-password"
        required={!user.id}
        minLength={8}
        hint={user.id ? 'Leave empty to keep the current password.' : 'At least 8 characters. Ask the user to change it after signing in.'}
        error={action.fields.password}
      />
      {user.id && (
        <Field label="Account" as="select" name="active" defaultValue={user.active ? 'yes' : 'no'} hint="A deactivated user is signed out and cannot sign in.">
          <option value="yes">Active</option>
          <option value="no">Deactivated</option>
        </Field>
      )}
    </FormDialog>
  );
}
