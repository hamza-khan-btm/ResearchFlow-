import { Link } from 'react-router';
import { useAuth } from '../auth.jsx';
import ProgressTable from '../components/ProgressTable.jsx';
import { Empty, Loaded, PageTitle, Section, Status } from '../components/ui.jsx';
import { formatDay, formatMoment, statusNames, today } from '../format.js';
import { useLoad } from '../hooks.js';

const views = { student: StudentView, supervisor: SupervisorView, admin: AdminView };
const linkClass = 'font-semibold text-cloth underline underline-offset-2';

export default function Dashboard() {
  const View = views[useAuth().user.role];
  const dashboard = useLoad('/dashboard');
  return (
    <>
      <PageTitle>Dashboard</PageTitle>
      <Loaded from={dashboard}>{(data) => <View {...data} />}</Loaded>
    </>
  );
}

function StudentView({ project, milestones, deadlines, feedback }) {
  if (!project) {
    return (
      <>
        <Empty>You are not in a project yet. Your FYP coordinator adds you to one.</Empty>
        <Deadlines deadlines={deadlines} />
      </>
    );
  }
  const base = `/projects/${project.id}`;
  return (
    <>
      <Section title={project.title}>
        <div className="grid gap-6 sm:grid-cols-2">
          <Share label="Objectives approved" done={project.objectives_approved} all={project.objectives} />
          <Share label="Milestones approved" done={project.milestones_approved} all={project.milestones} />
        </div>
        <p className="mt-4 text-sm">
          {project.last_update_week ? `Last weekly update: week of ${formatDay(project.last_update_week)}. ` : 'No weekly update yet. '}
          <Link to={`${base}/progress`} className={linkClass}>Weekly updates</Link>
        </p>
      </Section>
      <div className="grid gap-x-10 lg:grid-cols-2">
        <Section title="Next milestones">
          {milestones.length ? (
            <ul className="divide-y divide-line">
              {milestones.map((m) => (
                <li key={m.id} className="flex justify-between gap-4 py-2">
                  <span className="min-w-0 break-words">
                    <Link to={`${base}/milestones`} className={linkClass}>{m.title}</Link>
                    <span className="block text-sm text-muted">
                      {formatDay(m.due_date)}
                      {m.due_date < today() && <strong className="text-red-800"> (overdue)</strong>}
                    </span>
                  </span>
                  <Status value={m.status} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No open milestones.</Empty>
          )}
        </Section>
        <Deadlines deadlines={deadlines} />
      </div>
      <Section title="Latest feedback">
        {feedback.length ? (
          <ul className="divide-y divide-line">
            {feedback.map((f) => (
              <li key={f.id} className="max-w-prose py-3">
                <Link to={`${base}/${f.tab}`} className={`${linkClass} line-clamp-2 break-words`}>{f.subject}</Link>
                <p className="text-sm text-muted">
                  {f.author}, {formatMoment(f.created_at)}: {f.decision ? statusNames[f.decision] : 'Comment'}
                </p>
                {f.comment && <p className="mt-1 whitespace-pre-wrap break-words">{f.comment}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No feedback yet.</Empty>
        )}
      </Section>
    </>
  );
}

const kinds = { objectives: 'Objective', milestones: 'Milestone', documents: 'Document' };

function SupervisorView({ projects, waiting, deadlines }) {
  return (
    <>
      <Section title="Waiting for your review">
        {waiting.length ? (
          <ul className="divide-y divide-line">
            {waiting.map((item) => (
              <li key={`${item.tab}${item.id}`} className="py-2">
                <Link to={`/projects/${item.project_id}/${item.tab}`} className={`${linkClass} line-clamp-2 break-words`}>{item.subject}</Link>
                <span className="text-sm text-muted">{kinds[item.tab]}, {item.project}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Nothing is waiting for you.</Empty>
        )}
      </Section>
      <Section title="Your active projects">
        <ProgressTable caption="Your active projects" projects={projects} empty="No active projects are assigned to you." />
      </Section>
      <Deadlines deadlines={deadlines} />
    </>
  );
}

function AdminView({ totals, attention, deadlines }) {
  return (
    <>
      <dl className="mb-10 flex flex-wrap gap-x-12 gap-y-4">
        <Total name="Active projects">{totals.active}</Total>
        <Total name="Completed projects">{totals.completed}</Total>
        <Total name="Students">{totals.students}</Total>
        <Total name="Students without a project">{totals.students_without_project}</Total>
        <Total name="Supervisors">{totals.supervisors}</Total>
      </dl>
      <Section title="Projects needing attention">
        <p className="text-sm text-muted">Active projects with no supervisor, no students or an overdue milestone.</p>
        <ProgressTable caption="Projects needing attention" projects={attention} empty="No project needs attention." />
      </Section>
      <Deadlines deadlines={deadlines} />
    </>
  );
}

const Total = ({ name, children }) => (
  <div className="flex flex-col-reverse">
    <dt className="text-sm text-muted">{name}</dt>
    <dd className="font-serif text-3xl">{children}</dd>
  </div>
);

function Share({ label, done, all }) {
  return (
    <div>
      <p className="text-sm">{label}: <strong>{all ? `${done} of ${all}` : 'none added yet'}</strong></p>
      <div aria-hidden="true" className="mt-2 h-2 bg-line">
        <div className="h-full bg-cloth" style={{ width: `${all ? (done / all) * 100 : 0}%` }} />
      </div>
    </div>
  );
}

function Deadlines({ deadlines }) {
  return (
    <Section title="Upcoming deadlines">
      {deadlines.length ? (
        <ul className="divide-y divide-line">
          {deadlines.map((d) => (
            <li key={d.id} className="py-2">
              {d.title}
              <span className="block text-sm text-muted">{formatDay(d.due_date)}{d.department && `, ${d.department}`}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No upcoming deadlines.</Empty>
      )}
    </Section>
  );
}
