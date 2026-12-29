import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth.jsx';
import ProjectForm from '../components/ProjectForm.jsx';
import { Button, Field, Loaded, PageTitle, Table } from '../components/ui.jsx';
import { projectStatusNames } from '../format.js';
import { useLoad } from '../hooks.js';

export default function Projects() {
  const admin = useAuth().user.role === 'admin';
  const projects = useLoad('/projects');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const matches = (p) =>
    `${p.title} ${p.students ?? ''} ${p.supervisor ?? ''}`.toLowerCase().includes(search.trim().toLowerCase());
  return (
    <>
      <PageTitle actions={admin && <Button onClick={() => setAdding(true)}>Add project</Button>}>Projects</PageTitle>
      <div className="mb-4 max-w-sm">
        <Field label="Search by title or person" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <Loaded from={projects}>
        {(rows) => (
          <Table
            caption="Projects"
            rows={rows.filter(matches)}
            empty={rows.length ? 'No projects match this search.' : admin ? 'No projects yet. Add the first one.' : 'No projects are assigned to you yet.'}
            columns={[
              ['Title', (p) => <Link to={`/projects/${p.id}`} className="font-semibold text-cloth underline underline-offset-2">{p.title}</Link>],
              ['Students', (p) => p.students ?? 'None yet'],
              ['Supervisor', (p) => p.supervisor ?? 'Not assigned'],
              ['Department', (p) => p.department],
              ['Status', (p) => projectStatusNames[p.status]],
            ]}
          />
        )}
      </Loaded>
      {adding && (
        <ProjectForm
          project={null}
          close={(changed) => {
            setAdding(false);
            if (changed === true) projects.reload();
          }}
        />
      )}
    </>
  );
}
