import { BrowserRouter, Link, Route, Routes, useOutletContext } from 'react-router';
import { AuthProvider, useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { PageTitle } from './components/ui.jsx';
import Account from './pages/Account.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Deadlines from './pages/Deadlines.jsx';
import Departments from './pages/Departments.jsx';
import Login from './pages/Login.jsx';
import Project from './pages/Project.jsx';
import Documents from './pages/project/Documents.jsx';
import Experiments from './pages/project/Experiments.jsx';
import Milestones from './pages/project/Milestones.jsx';
import Objectives from './pages/project/Objectives.jsx';
import Overview from './pages/project/Overview.jsx';
import Progress from './pages/project/Progress.jsx';
import Projects from './pages/Projects.jsx';
import Report from './pages/Report.jsx';
import Users from './pages/Users.jsx';

const NotFound = () => (
  <>
    <PageTitle>Page not found</PageTitle>
    <Link to="/" className="underline">Go to the first page</Link>
  </>
);

// Tabs of a project get the loaded project from the page around them.
const Tab = ({ page: Page }) => <Page project={useOutletContext()} />;

function Pages() {
  const { user } = useAuth();
  if (!user) return <Login />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="account" element={<Account />} />
        <Route path="projects/:projectId" element={<Project />}>
          <Route index element={<Tab page={Overview} />} />
          <Route path="objectives" element={<Tab page={Objectives} />} />
          <Route path="milestones" element={<Tab page={Milestones} />} />
          <Route path="progress" element={<Tab page={Progress} />} />
          <Route path="experiments" element={<Tab page={Experiments} />} />
          <Route path="documents" element={<Tab page={Documents} />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        {user.role !== 'student' && <Route path="projects" element={<Projects />} />}
        {user.role !== 'student' && <Route path="report" element={<Report />} />}
        {user.role === 'admin' && (
          <>
            <Route path="users" element={<Users />} />
            <Route path="departments" element={<Departments />} />
            <Route path="deadlines" element={<Deadlines />} />
          </>
        )}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Pages />
      </AuthProvider>
    </BrowserRouter>
  );
}
