import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { PageTitle } from './components/ui.jsx';
import Account from './pages/Account.jsx';
import Login from './pages/Login.jsx';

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
