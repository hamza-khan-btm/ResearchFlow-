import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth.jsx';
import { roleNames } from '../format.js';
import { useAction } from '../hooks.js';
import { ErrorNote } from './ui.jsx';

const links = {
  student: [['/', 'Dashboard']],
  supervisor: [
    ['/', 'Dashboard'],
    ['/projects', 'Projects'],
    ['/report', 'Report'],
  ],
  admin: [
    ['/', 'Dashboard'],
    ['/projects', 'Projects'],
    ['/users', 'Users'],
    ['/departments', 'Departments'],
    ['/deadlines', 'Deadlines'],
    ['/report', 'Report'],
  ],
};

const linkClass = ({ isActive }) =>
  `block rounded px-3 py-2 text-sm ${isActive ? 'bg-cloth-dark font-semibold text-gold' : 'text-white hover:bg-cloth-dark'}`;

export default function Layout() {
  const { user, signOut } = useAuth();
  const leaving = useAction(signOut);
  return (
    <div className="min-h-screen md:flex">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-3">Skip to content</a>
      <header className="bg-cloth px-4 py-4 text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:overflow-y-auto md:py-6">
        <p className="px-3 font-serif text-2xl text-gold">ResearchFlow</p>
        <nav aria-label="Main" className="mt-3 flex flex-wrap gap-1 md:mt-8 md:flex-col">
          {links[user.role].map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={linkClass}>{label}</NavLink>
          ))}
          {user.project_id && <NavLink to={`/projects/${user.project_id}`} className={linkClass}>My project</NavLink>}
        </nav>
        <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-white/25 pt-3 md:mt-auto md:block">
          <p className="px-3 text-sm break-words">{user.name}<span className="block text-white/80">{roleNames[user.role]}</span></p>
          <NavLink to="/account" className={linkClass}>Change password</NavLink>
          <button type="button" onClick={leaving.run} disabled={leaving.busy} className={`${linkClass({})} text-left`}>Sign out</button>
          <ErrorNote error={leaving.error} />
        </div>
      </header>
      <main id="content" className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-5xl"><Outlet /></div>
      </main>
    </div>
  );
}
