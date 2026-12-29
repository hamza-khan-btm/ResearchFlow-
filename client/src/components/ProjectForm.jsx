import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { projectStatusNames } from '../format.js';
import { useAction, useLoad } from '../hooks.js';
import { Field, FormDialog, Loaded } from './ui.jsx';

// project: the answer of GET /projects/:id, or null for a new one.
export default function ProjectForm({ project, close }) {
  const admin = useAuth().user.role === 'admin';
  const [studentIds, setStudentIds] = useState(() => project?.members.map((m) => m.id) ?? []);
  const action = useAction(async (values) => {
    const body = admin ? { ...values, student_ids: studentIds } : values;
    await (project ? api('PUT', `/projects/${project.id}`, body) : api('POST', '/projects', body));
    close(true);
  });
  return (
    <FormDialog title={project ? 'Edit project' : 'Add project'} submitLabel="Save project" action={action} onClose={close}>
      <Field label="Title" name="title" required maxLength={200} defaultValue={project?.title} error={action.fields.title} />
      <Field label="Description" as="textarea" rows={4} name="description" maxLength={5000} defaultValue={project?.description} error={action.fields.description} />
      {admin && <Assignment project={project} fields={action.fields} studentIds={studentIds} setStudentIds={setStudentIds} />}
    </FormDialog>
  );
}

function Assignment({ project, fields, studentIds, setStudentIds }) {
  const departments = useLoad('/departments');
  const users = useLoad('/users');
  const [search, setSearch] = useState('');
  return (
    <Loaded from={departments}>
      {(departmentRows) => (
        <Loaded from={users}>
          {(people) => {
            const supervisors = people.filter((u) => u.role === 'supervisor' && (u.active || u.id === project?.supervisor_id));
            const students = people.filter(
              (u) => u.role === 'student' && (project && u.project_id === project.id ? true : u.active && !u.project_id),
            );
            const shown = students.filter(
              (u) => studentIds.includes(u.id) || `${u.name} ${u.email}`.toLowerCase().includes(search.trim().toLowerCase()),
            );
            return (
              <>
                <Field label="Department" as="select" name="department_id" required defaultValue={project?.department_id ?? ''} error={fields.department_id}>
                  <option value="" disabled>Choose a department</option>
                  {departmentRows.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Field>
                <Field label="Supervisor" as="select" name="supervisor_id" defaultValue={project?.supervisor_id ?? ''} error={fields.supervisor_id}>
                  <option value="">Not assigned yet</option>
                  {supervisors.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </Field>
                <fieldset>
                  <legend className="text-sm font-semibold">Students</legend>
                  <p className="text-sm text-muted">Only students without a project are listed.</p>
                  <input
                    type="search"
                    aria-label="Search students"
                    placeholder="Search students"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="my-2 block min-h-11 w-full rounded-xl border border-[#7f9a9e] bg-white px-3.5 py-2.5"
                  />
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-line bg-mist p-3">
                    {shown.map((u) => (
                      <label key={u.id} className="flex gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-white">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0 accent-sea"
                          checked={studentIds.includes(u.id)}
                          onChange={(e) =>
                            setStudentIds((ids) => (e.target.checked ? [...ids, u.id] : ids.filter((other) => other !== u.id)))
                          }
                        />
                        <span className="min-w-0 break-words">{u.name} ({u.email})</span>
                      </label>
                    ))}
                    {!shown.length && <p className="text-sm text-muted">No free student found.</p>}
                  </div>
                  {fields.student_ids && <p className="mt-1 text-sm text-coral-dark">{fields.student_ids}</p>}
                </fieldset>
                {project && (
                  <Field label="Status" as="select" name="status" defaultValue={project.status} hint="Completed and archived projects are read-only for students and supervisors.">
                    {Object.entries(projectStatusNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                  </Field>
                )}
              </>
            );
          }}
        </Loaded>
      )}
    </Loaded>
  );
}
