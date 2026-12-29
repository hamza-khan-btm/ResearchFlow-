import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth.jsx';
import { roleNames } from '../format.js';
import { useAction, useShowActive } from '../hooks.js';
import { Avatar, Brand, Icon, Wave } from './art.jsx';
import { ErrorNote } from './ui.jsx';

const links = {
  student: [['/', 'Dashboard', 'home']],
  supervisor: [
    ['/', 'Dashboard', 'home'],
    ['/projects', 'Projects', 'folder'],
    ['/report', 'Report', 'chart'],
  ],
  admin: [
    ['/', 'Dashboard', 'home'],
    ['/projects', 'Projects', 'folder'],
    ['/users', 'Users', 'users'],
    ['/departments', 'Departments', 'building'],
    ['/deadlines', 'Deadlines', 'calendar'],
    ['/report', 'Report', 'chart'],
  ],
};

const linkClass = ({ isActive }) =>
  `group relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition duration-200 ${
    isActive ? 'font-semibold text-deep' : 'text-white/90 hover:bg-white/10 hover:text-white md:hover:translate-x-1'
  }`;

const Item = ({ to, icon, end, children }) => (
  <NavLink to={to} end={end} className={linkClass}>
    <Icon name={icon} className="size-5 transition-transform duration-200 group-hover:scale-110" />
    {children}
  </NavLink>
);

export default function Layout() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const leaving = useAction(signOut);
  const nav = useShowActive(pathname);
  // The tabs of one project share a page, so they do not replay the page motion.
  const page = pathname.split('/').slice(0, 3).join('/');
  return (
    <div className="min-h-screen md:flex">
      <a href="#content" className="sr-only z-10 focus:not-sr-only focus:absolute focus:bg-white focus:p-3">Skip to content</a>
      <header className="relative flex flex-wrap items-center gap-x-1 gap-y-3 overflow-hidden bg-deep px-4 py-3 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:flex-col md:flex-nowrap md:items-stretch md:overflow-y-auto md:py-7">
        <Wave className="bottom-0 hidden h-44 w-[800%] text-sea/50 md:block" seconds={110} back />
        <Brand className="relative mr-auto text-lg md:mx-3 md:text-xl" />
        <nav ref={nav} aria-label="Main" className="relative order-last -mx-4 flex w-screen gap-1 overflow-x-auto px-4 pb-1 md:order-none md:mx-0 md:mt-7 md:w-auto md:flex-col md:overflow-visible md:px-0">
          <span aria-hidden="true" className="marker rounded-xl bg-white shadow-lift" />
          {links[user.role].map(([to, label, icon]) => <Item key={to} to={to} icon={icon} end={to === '/'}>{label}</Item>)}
          {user.project_id && <Item to={`/projects/${user.project_id}`} icon="flag">My project</Item>}
        </nav>
        <div className="relative flex items-center md:mt-auto md:block md:space-y-1">
          <div className="hidden items-center gap-3 px-3 pb-3 md:flex">
            <Avatar name={user.name} className="size-10 text-sm" />
            <p className="min-w-0 text-sm font-semibold break-words">{user.name}<span className="block font-normal text-white/80">{roleNames[user.role]}</span></p>
          </div>
          <NavLink to="/account" className={(link) => `${linkClass(link)} ${link.isActive ? 'rounded-xl bg-white shadow-lift' : ''}`}>
            <Icon name="key" /><span className="max-md:sr-only">Change password</span>
          </NavLink>
          <button type="button" onClick={leaving.run} disabled={leaving.busy} className={`${linkClass({})} md:w-full`}>
            <Icon name="exit" /><span className="max-md:sr-only">Sign out</span>
          </button>
          <ErrorNote error={leaving.error} />
        </div>
      </header>
      <main id="content" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-9 lg:px-12">
        <div key={page} className="mx-auto max-w-6xl animate-rise"><Outlet /></div>
      </main>
    </div>
  );
}
