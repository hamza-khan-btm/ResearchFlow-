import { useState } from 'react';
import { NavLink, Outlet, useParams } from 'react-router';
import { useAuth } from '../auth.jsx';
import ProjectForm from '../components/ProjectForm.jsx';
import { Button, Loaded, PageTitle } from '../components/ui.jsx';
import { projectStatusNames } from '../format.js';
import { useLoad } from '../hooks.js';

export default function Project() {
  const { projectId } = useParams();
  const project = useLoad(`/projects/${projectId}`);
  return <Loaded from={project}>{(data) => <Workspace key={data.id} project={data} reload={project.reload} />}</Loaded>;
}

const tabs = [
  ['', 'Overview'],
  ['objectives', 'Objectives'],
  ['milestones', 'Milestones'],
  ['progress', 'Weekly updates'],
  ['experiments', 'Experiments'],
  ['documents', 'Documents'],
];

function Workspace({ project, reload }) {
  const { role } = useAuth().user;
  const [editing, setEditing] = useState(false);
  const canEdit = role === 'admin' || (role === 'student' && project.status === 'active');
  return (
    <>
      <PageTitle actions={canEdit && <Button kind="secondary" onClick={() => setEditing(true)}>Edit project</Button>}>{project.title}</PageTitle>
      <dl className="mb-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <Fact name="Group">{project.members.map((m) => m.name).join(', ') || 'No students yet'}</Fact>
        <Fact name="Supervisor">{project.supervisor ?? 'Not assigned'}</Fact>
        <Fact name="Department">{project.department}</Fact>
        <Fact name="Status">{projectStatusNames[project.status]}</Fact>
      </dl>
      <nav aria-label="Project" className="mb-8 flex flex-wrap gap-x-6 gap-y-1 border-b border-line">
        {tabs.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) => `-mb-px border-b-2 py-2 text-sm ${isActive ? 'border-cloth font-semibold' : 'border-transparent hover:border-muted'}`}
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet context={project} />
      {editing && (
        <ProjectForm
          project={project}
          close={(changed) => {
            setEditing(false);
            if (changed === true) reload();
          }}
        />
      )}
    </>
  );
}

const Fact = ({ name, children }) => (
  <div>
    <dt className="text-muted">{name}</dt>
    <dd className="font-semibold break-words">{children}</dd>
  </div>
);
