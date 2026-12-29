import { formatDay, statusIcons, statusNames, today } from '../format.js';
import { useLoad } from '../hooks.js';
import { Boat, Icon } from './art.jsx';
import { ErrorNote, Loading } from './ui.jsx';

const HIGH = 34;
const LOW = 58;
const heightAt = (i) => (i % 2 ? LOW : HIGH);

// The milestones of one project as stops on the water. The boat stands at the last
// stop up to which everything is approved.
export default function MilestonePath({ projectId }) {
  const { data, error, reload } = useLoad(`/projects/${projectId}/milestones`);
  if (error) return <ErrorNote error={error} retry={reload} />;
  if (!data) return <Loading />;
  if (!data.length) return <p className="opacity-80">No milestones yet. They appear here as stops on the way to the final report.</p>;

  const stops = [...data].sort((a, b) => a.due_date.localeCompare(b.due_date) || a.id - b.id);
  const open = stops.findIndex((m) => m.status !== 'approved');
  const reached = open < 0 ? stops.length : open;
  const x = (i) => (i + 0.5) * 100;
  let line = `M0 ${LOW} C25 ${LOW} 25 ${HIGH} ${x(0)} ${HIGH}`;
  for (let i = 1; i < stops.length; i++) {
    line += ` C${x(i) - 50} ${heightAt(i - 1)} ${x(i) - 50} ${heightAt(i)} ${x(i)} ${heightAt(i)}`;
  }
  const share = reached ? ((reached - 0.5) / stops.length) * 100 : 0;
  const draw = (className, style) => (
    <svg viewBox={`0 0 ${stops.length * 100} 90`} preserveAspectRatio="none" aria-hidden="true" className={`absolute inset-x-0 top-10 h-[90px] w-full ${className}`} style={style}>
      <path d={line} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
  return (
    <div className="overflow-x-auto pb-1">
      <div className="relative" style={{ minWidth: `${stops.length * 8.5}rem` }}>
        {draw('opacity-25')}
        <div className="reveal absolute inset-x-0 top-0 h-[130px]" style={{ clipPath: `inset(0 ${100 - share}% 0 0)` }}>{draw('text-coral')}</div>
        <div className="sail absolute" style={{ left: `${share}%`, top: `${40 + (reached ? heightAt(reached - 1) : LOW) - 54}px` }}>
          <div className={reached ? '-translate-x-1/2' : ''}><Boat className="w-14 animate-bob drop-shadow-md" /></div>
        </div>
        <ol aria-label="Milestone path" className="flex">
          {stops.map((m, i) => (
            <li key={m.id} className="flex-1 basis-0 px-2 text-center">
              <span className="relative block h-[136px]">
                <span
                  className={`absolute left-1/2 flex size-8 -translate-1/2 items-center justify-center rounded-full border-2 ${m.status === 'approved' ? 'border-coral bg-coral text-deep' : 'border-lagoon bg-white text-sea'}`}
                  style={{ top: 40 + heightAt(i) }}
                >
                  <Icon name={statusIcons[m.status]} className="size-4" />
                </span>
              </span>
              <span className="line-clamp-2 text-sm font-semibold break-words">{m.title}</span>
              <span className="block text-sm opacity-80">{formatDay(m.due_date)}</span>
              <span className="block text-sm opacity-80">
                {m.status !== 'approved' && m.due_date < today() ? <strong>Overdue</strong> : statusNames[m.status]}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
