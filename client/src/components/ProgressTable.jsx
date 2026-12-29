import { Link } from 'react-router';
import { formatDay } from '../format.js';
import { linkClass, Table } from './ui.jsx';

const outOf = (done, all) =>
  all ? (
    <span className="block max-w-28">
      {done} of {all}
      <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-foam">
        <span className="grow-x block h-full rounded-full bg-lagoon" style={{ width: `${(done / all) * 100}%` }} />
      </span>
    </span>
  ) : (
    'None yet'
  );

// The progress of many projects, used by the dashboards and the report.
export default function ProgressTable({ caption, projects, empty }) {
  return (
    <Table
      caption={caption}
      rows={projects}
      empty={empty}
      columns={[
        ['Project', (p) => <Link to={`/projects/${p.id}`} className={linkClass}>{p.title}</Link>],
        ['Students', (p) => p.students ?? 'None yet'],
        ['Supervisor', (p) => p.supervisor ?? 'Not assigned'],
        ['Objectives approved', (p) => outOf(p.objectives_approved, p.objectives)],
        ['Milestones approved', (p) => outOf(p.milestones_approved, p.milestones)],
        ['Overdue', (p) => (p.milestones_overdue ? <strong className="text-coral-dark">{p.milestones_overdue}</strong> : 'None')],
        ['Last weekly update', (p) => (p.last_update_week ? `Week of ${formatDay(p.last_update_week)}` : 'None yet')],
      ]}
    />
  );
}
