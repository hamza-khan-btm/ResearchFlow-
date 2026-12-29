import { useState } from 'react';
import { NavLink, Outlet, useLocation, useParams } from 'react-router';
import { useAuth } from '../auth.jsx';
import ProjectForm from '../components/ProjectForm.jsx';
import { Banner } from '../components/art.jsx';
import { Button, Loaded } from '../components/ui.jsx';
import { projectStatusNames } from '../format.js';
import { useLoad, useShowActive } from '../hooks.js';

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
  const { pathname } = useLocation();
  const [editing, setEditing] = useState(false);
  const nav = useShowActive(pathname);
  const canEdit = role === 'admin' || (role === 'student' && project.status === 'active');
  return (
    <>
      <Banner boat>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="min-w-0 text-3xl font-bold break-words md:text-4xl">{project.title}</h1>
          {canEdit && <Button kind="secondary" icon="pencil" onClick={() => setEditing(true)}>Edit project</Button>}
        </div>
        <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Fact name="Group">{project.members.map((m) => m.name).join(', ') || 'No students yet'}</Fact>
          <Fact name="Supervisor">{project.supervisor ?? 'Not assigned'}</Fact>
          <Fact name="Department">{project.department}</Fact>
          <Fact name="Status">{projectStatusNames[project.status]}</Fact>
        </dl>
      </Banner>
      <nav ref={nav} aria-label="Project" className="relative mb-6 flex gap-1 overflow-x-auto">
        <span aria-hidden="true" className="marker after:absolute after:inset-x-4 after:bottom-1 after:h-1 after:rounded-full after:bg-coral" />
        {tabs.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `relative shrink-0 rounded-lg px-4 py-3 text-sm transition-colors after:absolute after:inset-x-4 after:bottom-1 after:h-1 after:rounded-full after:bg-coral after:scale-x-0 after:transition-transform after:duration-300 ${isActive ? 'font-semibold text-deep' : 'text-muted hover:text-deep hover:after:scale-x-40'}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <div key={pathname} className="animate-rise"><Outlet context={project} /></div>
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
    <dt className="text-white/80">{name}</dt>
    <dd className="font-semibold break-words">{children}</dd>
  </div>
);
