import { Link } from 'react-router';
import { formatDay } from '../format.js';
import { Table } from './ui.jsx';

const outOf = (done, all) => (all ? `${done} of ${all}` : 'None yet');

// The progress of many projects, used by the dashboards and the report.
export default function ProgressTable({ caption, projects, empty }) {
  return (
    <Table
      caption={caption}
      rows={projects}
      empty={empty}
      columns={[
        ['Project', (p) => <Link to={`/projects/${p.id}`} className="font-semibold text-cloth underline underline-offset-2">{p.title}</Link>],
        ['Students', (p) => p.students ?? 'None yet'],
        ['Supervisor', (p) => p.supervisor ?? 'Not assigned'],
        ['Objectives approved', (p) => outOf(p.objectives_approved, p.objectives)],
        ['Milestones approved', (p) => outOf(p.milestones_approved, p.milestones)],
        ['Overdue', (p) => (p.milestones_overdue ? <strong className="text-red-800">{p.milestones_overdue}</strong> : 'None')],
        ['Last weekly update', (p) => (p.last_update_week ? `Week of ${formatDay(p.last_update_week)}` : 'None yet')],
      ]}
    />
  );
}
