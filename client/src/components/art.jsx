// Drawings used across the app. All of them are decoration, so screen readers skip them.
const icons = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.5c2.2.8 3.5 2.8 3.5 5.5',
  building: 'M4 20h16M6 20V9m4 11V9m4 11V9m4 11V9M3 9l9-5 9 5z',
  calendar: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4m8-4v4',
  chart: 'M4 20h16M7 16v-5m5 5V5m5 11V9',
  key: 'M8 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm4-4h9v3m-4-3v2',
  exit: 'M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4m5-12 4 4-4 4m4-4H9',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-14v5l3.5 2',
  pencil: 'm4 20 1-4L16 5l3 3L8 19z',
  back: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-2',
  trash: 'M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6m-6 4h6',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  flag: 'M6 21V4h12l-3 4 3 4H6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  download: 'M12 4v11m-5-5 5 5 5-5M5 20h14',
  upload: 'M12 16V5m-5 5 5-5 5 5M5 20h14',
  send: 'M4 12 20 4l-5 16-4-6z',
};

export const Icon = ({ name, className = 'size-5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={icons[name]} />
  </svg>
);

export const Boat = ({ className }) => (
  <svg viewBox="0 0 200 140" aria-hidden="true" className={className}>
    <path d="M100 0 52 88h48z" fill="#fff" />
    <path d="M100 0v88h48z" fill="#b9dfe2" />
    <path d="m0 62 100 34v44H50z" fill="#fff" />
    <path d="M200 62 100 96v44h50z" fill="#ff7a59" />
    <path d="m24 78 60 20m-50-2 50 17m-40 2 34 11" stroke="#8fc4c9" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const Brand = ({ className = '' }) => (
  <span className={`flex items-center gap-2.5 font-display font-bold tracking-tight ${className}`}>
    <Boat className="w-[1.7em]" />
    ResearchFlow
  </span>
);

export const Wave = ({ className, seconds = 18, back }) => (
  <svg
    viewBox="0 0 1600 100"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`wave ${className}`}
    style={{ animationDuration: `${seconds}s`, animationDirection: back && 'reverse' }}
  >
    <path fill="currentColor" d="M0 30 q100 -40 200 0 t200 0 t200 0 t200 0 t200 0 t200 0 t200 0 t200 0 V100 H0z" />
  </svg>
);

// The deep-water panel on top of a project. boat: a small boat sails along it.
export const Banner = ({ boat, children }) => (
  <div className="relative mb-6 animate-rise overflow-hidden rounded-3xl bg-deep px-5 pt-6 pb-16 text-white shadow-panel md:px-8 md:pt-8">
    <Wave className="bottom-0 h-16 text-sea/60" seconds={26} back />
    {boat && <div className="cruise absolute inset-x-0 bottom-5"><Boat className="w-11 animate-bob" /></div>}
    <Wave className="bottom-0 h-10 text-lagoon/50" seconds={16} />
    <div className="relative">{children}</div>
  </div>
);

export const Avatar = ({ name, className = 'size-9 text-xs' }) => (
  <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full bg-foam font-bold text-sea ${className}`}>
    {name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0].toUpperCase()).join('')}
  </span>
);

export const Person = ({ name }) => (
  <span className="flex items-center gap-3">
    <Avatar name={name} />
    <span className="min-w-0 font-semibold break-words">{name}</span>
  </span>
);
