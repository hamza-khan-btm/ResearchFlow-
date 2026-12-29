import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { Button, ErrorNote, Field } from '../components/ui.jsx';
import { useAction } from '../hooks.js';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction(() => signIn(email, password));
  return (
    <div className="min-h-screen md:grid md:grid-cols-2">
      <div className="bg-cloth px-8 py-10 text-white md:flex md:flex-col md:justify-center md:px-16">
        <h1 className="font-serif text-4xl text-gold md:text-5xl">ResearchFlow</h1>
        <p className="mt-4 max-w-sm text-lg">Final Year Projects from the first objective to the final report.</p>
      </div>
      <main className="flex items-center px-8 py-10 md:px-16">
        <form
          className="w-full max-w-sm space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            action.run();
          }}
        >
          <h2 className="font-serif text-2xl">Sign in</h2>
          <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} error={action.fields.email} />
          <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} error={action.fields.password} />
          <ErrorNote error={action.error} />
          <Button type="submit" busy={action.busy}>Sign in</Button>
          <p className="text-sm text-muted">No account or forgot your password? Ask your FYP coordinator.</p>
        </form>
      </main>
    </div>
  );
}
