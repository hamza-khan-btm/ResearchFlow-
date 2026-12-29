import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { PageTitle } from './components/ui.jsx';
import Account from './pages/Account.jsx';
import Deadlines from './pages/Deadlines.jsx';
import Departments from './pages/Departments.jsx';
import Login from './pages/Login.jsx';
import Project from './pages/Project.jsx';
import Projects from './pages/Projects.jsx';
import Users from './pages/Users.jsx';

const Home = () => <PageTitle>Welcome, {useAuth().user.name}</PageTitle>;

const NotFound = () => (
  <>
    <PageTitle>Page not found</PageTitle>
    <Link to="/" className="underline">Go to the first page</Link>
  </>
);

function Pages() {
  const { user } = useAuth();
  if (!user) return <Login />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="account" element={<Account />} />
        <Route path="projects/:projectId" element={<Project />} />
        {user.role !== 'student' && <Route path="projects" element={<Projects />} />}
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
