import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { Boat, Brand, Wave } from '../components/art.jsx';
import { Button, ErrorNote, Field } from '../components/ui.jsx';
import { useAction } from '../hooks.js';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction(() => signIn(email, password));
  return (
    <div className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Scene />
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <form
          className="stagger w-full max-w-sm space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            action.run();
          }}
        >
          <h2 className="text-3xl font-bold">Sign in</h2>
          <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} error={action.fields.email} />
          <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} error={action.fields.password} />
          <ErrorNote error={action.error} />
          <Button type="submit" wide busy={action.busy}>Sign in</Button>
          <p className="text-sm text-muted">No account or forgot your password? Ask your FYP coordinator.</p>
        </form>
      </main>
    </div>
  );
}

const Scene = () => (
  <div className="relative h-[46vh] min-h-80 overflow-hidden bg-linear-to-b from-deep via-lagoon via-60% to-[#ffd2b5] to-80% text-white lg:h-auto">
    <div className="absolute top-[52%] left-[66%] size-28 rounded-full bg-[#ffe9d6] shadow-[0_0_90px_30px_rgb(255_210_181/0.55)] lg:size-44" />
    <svg viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true" className="absolute bottom-[14%] h-[31%] w-full">
      <path d="M0 200V110C90 40 150 60 230 120S380 60 450 110s120 60 180 30 120-70 170-50v110z" fill="#5fb0b3" />
      <path d="M0 200v-50c70-40 130-30 210 10s170 10 240 10 150-60 220-40 90 30 130 20v50z" fill="#2f8790" />
    </svg>
    <Wave className="bottom-0 h-[31%] w-[400%] text-lagoon" seconds={60} back />
    <div className="absolute bottom-[17%] left-[30%] w-36 animate-bob sm:w-48 lg:bottom-[18%] lg:w-72"><Boat className="w-full" /></div>
    <Wave className="bottom-0 h-[23%] w-[400%] text-sea" seconds={40} />
    <Wave className="bottom-0 h-[13%] w-[400%] text-deep" seconds={26} back />
    <div className="stagger relative px-6 pt-7 lg:px-14 lg:pt-14">
      <h1 className="text-3xl lg:text-5xl"><Brand /></h1>
      <p className="mt-3 max-w-md text-lg lg:mt-5 lg:text-2xl">Final Year Projects from the first objective to the final report.</p>
    </div>
  </div>
);
