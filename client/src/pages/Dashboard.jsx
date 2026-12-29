import { Link } from 'react-router';
import { useAuth } from '../auth.jsx';
import { Banner, Icon } from '../components/art.jsx';
import MilestonePath from '../components/MilestonePath.jsx';
import ProgressTable from '../components/ProgressTable.jsx';
import { Empty, linkClass, Loaded, PageTitle, Section, Status } from '../components/ui.jsx';
import { daysLeft, formatDay, formatMoment, splitDay, statusNames, today } from '../format.js';
import { useLoad } from '../hooks.js';
import { useCount } from '../motion.js';

const views = { student: StudentView, supervisor: SupervisorView, admin: AdminView };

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
      <Banner>
        <h2 className="mb-2 text-2xl font-bold break-words md:text-3xl">{project.title}</h2>
        <MilestonePath projectId={project.id} />
      </Banner>
      <Section title="Progress">
        <div className="grid gap-6 sm:grid-cols-2">
          <Share label="Objectives approved" done={project.objectives_approved} all={project.objectives} />
          <Share label="Milestones approved" done={project.milestones_approved} all={project.milestones} />
        </div>
        <p className="mt-5 text-sm">
          {project.last_update_week ? `Last weekly update: week of ${formatDay(project.last_update_week)}. ` : 'No weekly update yet. '}
          <Link to={`${base}/progress`} className={linkClass}>Weekly updates</Link>
        </p>
      </Section>
      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Next milestones">
          {milestones.length ? (
            <ul className="stagger divide-y divide-line">
              {milestones.map((m) => (
                <li key={m.id} className="flex justify-between gap-4 py-3">
                  <span className="min-w-0 break-words">
                    <Link to={`${base}/milestones`} className={linkClass}>{m.title}</Link>
                    <span className="block text-sm text-muted">
                      {formatDay(m.due_date)}
                      {m.due_date < today() && <strong className="text-coral-dark"> (overdue)</strong>}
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
          <ul className="stagger divide-y divide-line">
            {feedback.map((f) => (
              <li key={f.id} className="py-3">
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
const kindIcons = { objectives: 'target', milestones: 'flag', documents: 'file' };

function SupervisorView({ projects, waiting, deadlines }) {
  return (
    <>
      <Section title="Waiting for your review">
        {waiting.length ? (
          <ul className="stagger divide-y divide-line">
            {waiting.map((item) => (
              <li key={`${item.tab}${item.id}`}>
                <Link to={`/projects/${item.project_id}/${item.tab}`} className="group -mx-3 flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors hover:bg-mist">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-foam text-sea"><Icon name={kindIcons[item.tab]} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-semibold break-words">{item.subject}</span>
                    <span className="text-sm text-muted">{kinds[item.tab]}, {item.project}</span>
                  </span>
                  <Icon name="arrow" className="size-5 text-sea transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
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
      <dl className="stagger mb-6 grid grid-cols-2 gap-x-6 gap-y-6 rounded-3xl bg-deep p-6 text-white shadow-panel md:grid-cols-5 md:p-8">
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
  <div className="flex flex-col-reverse justify-end">
    <dt className="text-sm text-white/80">{name}</dt>
    <dd className="font-display text-4xl font-bold md:text-5xl">{useCount(children)}</dd>
  </div>
);

function Share({ label, done, all }) {
  const count = useCount(done);
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="w-24 shrink-0 -rotate-90" fill="none" strokeWidth="11">
        <circle cx="50" cy="50" r="42" className="stroke-foam" />
        {done > 0 && <circle cx="50" cy="50" r="42" pathLength="100" strokeDasharray={`${(done / all) * 100} 100`} className="ring stroke-lagoon" />}
      </svg>
      <p className="text-muted">
        <strong className="block font-display text-2xl text-ink">{all ? `${count} of ${all}` : 'None yet'}</strong>
        {label}
      </p>
    </div>
  );
}

// A leaf of a tear-off calendar. The full date stands beside it.
function DateLeaf({ day }) {
  const [number, month] = splitDay(day);
  return (
    <span aria-hidden="true" className="w-13 shrink-0 overflow-hidden rounded-xl border border-line text-center leading-none">
      <span className="block bg-coral py-1 text-xs font-bold text-deep">{month}</span>
      <span className="block py-1.5 font-display text-xl font-bold">{number}</span>
    </span>
  );
}

function Deadlines({ deadlines }) {
  return (
    <Section title="Upcoming deadlines">
      {deadlines.length ? (
        <ul className="stagger divide-y divide-line">
          {deadlines.map((d) => (
            <li key={d.id} className="flex items-center gap-4 py-3">
              <DateLeaf day={d.due_date} />
              <span className="min-w-0 font-semibold break-words">
                {d.title}
                <span className="block text-sm font-normal text-muted">{formatDay(d.due_date)}, {daysLeft(d.due_date)}{d.department && `, ${d.department}`}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No upcoming deadlines.</Empty>
      )}
    </Section>
  );
}
