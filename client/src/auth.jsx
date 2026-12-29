import { createContext, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from './api.js';
import { ErrorNote, Loading } from './components/ui.jsx';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState(null);

  useEffect(() => {
    api('GET', '/auth/me').then(
      (data) => setUser(data.user),
      (problem) => (problem.status === 401 ? setUser(null) : setError(problem)),
    );
    const signedOut = () => setUser(null);
    window.addEventListener('signed-out', signedOut);
    return () => window.removeEventListener('signed-out', signedOut);
  }, []);

  // welcome: the motion to finish before the dashboard replaces the sign-in page.
  async function signIn(email, password, welcome) {
    const data = await api('POST', '/auth/login', { email, password });
    await welcome(data.user);
    if (document.startViewTransition) document.startViewTransition(() => flushSync(() => setUser(data.user)));
    else setUser(data.user);
  }
  async function signOut() {
    await api('POST', '/auth/logout');
    setUser(null);
  }

  if (error) return <div className="p-8"><ErrorNote error={error} retry={() => window.location.reload()} /></div>;
  if (user === undefined) return <div className="p-8"><Loading /></div>;
  return <AuthContext value={{ user, signIn, signOut }}>{children}</AuthContext>;
}
