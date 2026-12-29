import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useAuth } from '../auth.jsx';
import { Boat, Brand, Wave } from '../components/art.jsx';
import { Button, ErrorNote, Field } from '../components/ui.jsx';
import { useAction } from '../hooks.js';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [welcome, setWelcome] = useState(null);
  const [failed, setFailed] = useState(false);
  const flood = useRef(null);
  const form = useRef(null);
  const action = useAction(async () => {
    setFailed(false);
    try {
      await signIn(email, password, async (user) => {
        flushSync(() => setWelcome(user.name));
        // Without motion there is nothing to wait for. A hidden browser tab may never finish its animations.
        const moving = flood.current.getAnimations?.() ?? [];
        if (moving.length) await Promise.race([moving[0].finished, new Promise((done) => setTimeout(done, 2500))]);
      });
    } catch (error) {
      setFailed(true);
      form.current?.elements.password.select();
      throw error;
    }
  });
  const wrong = failed && action.error?.status === 401;
  const edit = (set) => (event) => {
    set(event.target.value);
    setFailed(false);
  };
  return (
    <div className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Scene mood={welcome ? 'away' : failed ? 'storm' : 'calm'} />
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <form
          ref={form}
          className={`stagger w-full max-w-sm space-y-5 ${failed ? 'shake' : ''}`}
          onSubmit={(event) => {
            event.preventDefault();
            action.run();
          }}
        >
          <h2 className="text-3xl font-bold">Sign in</h2>
          <Field label="Email" type="email" autoComplete="username" required value={email} onChange={edit(setEmail)} error={action.fields.email} aria-invalid={wrong || Boolean(action.fields.email)} />
          <Field label="Password" name="password" type="password" autoComplete="current-password" required value={password} onChange={edit(setPassword)} error={action.fields.password} aria-invalid={wrong || Boolean(action.fields.password)} />
          <ErrorNote error={action.error} />
          <Button type="submit" wide busy={action.busy} busyLabel={<><Boat className="w-6 animate-bob" />Signing in…</>}>Sign in</Button>
          <p className="text-sm text-muted">No account or forgot your password? Ask your FYP coordinator.</p>
        </form>
      </main>
      {welcome && (
        <div ref={flood} className="flood fixed inset-0 z-20 flex items-center justify-center bg-deep px-6 text-white">
          <Boat className="absolute bottom-full left-1/2 mb-6 w-40 -translate-x-1/2 lg:w-56" />
          <div className="absolute inset-x-0 bottom-full -mb-px h-20 overflow-hidden">
            <Wave className="bottom-0 h-20 w-[400%] text-deep" seconds={12} />
          </div>
          <p role="status" className="text-center font-display text-4xl font-bold break-words lg:text-5xl">Welcome, {welcome}</p>
        </div>
      )}
    </div>
  );
}

const boatMoods = { calm: '', storm: 'storm', away: 'sail-off' };

const Scene = ({ mood }) => (
  <div className="relative h-[46vh] min-h-80 overflow-hidden bg-linear-to-b from-deep via-lagoon via-60% to-[#ffd2b5] to-80% text-white lg:h-auto">
    <div className="absolute top-[52%] left-[66%] size-28 rounded-full bg-[#ffe9d6] shadow-[0_0_90px_30px_rgb(255_210_181/0.55)] lg:size-44" />
    <svg viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true" className="absolute bottom-[14%] h-[31%] w-full">
      <path d="M0 200V110C90 40 150 60 230 120S380 60 450 110s120 60 180 30 120-70 170-50v110z" fill="#5fb0b3" />
      <path d="M0 200v-50c70-40 130-30 210 10s170 10 240 10 150-60 220-40 90 30 130 20v50z" fill="#2f8790" />
    </svg>
    <Wave className="bottom-0 h-[31%] w-[400%] text-lagoon" seconds={60} back />
    {mood === 'storm' && <div className="dusk absolute inset-0 bg-deep" />}
    <div className={`${boatMoods[mood]} absolute bottom-[17%] left-[30%] w-36 sm:w-48 lg:bottom-[18%] lg:w-72`}><Boat className="w-full animate-bob" /></div>
    <Wave className="bottom-0 h-[23%] w-[400%] text-sea" seconds={40} />
    <Wave className="bottom-0 h-[13%] w-[400%] text-deep" seconds={26} back />
    <div className="stagger relative px-6 pt-7 lg:px-14 lg:pt-14">
      <h1 className="text-3xl lg:text-5xl"><Brand /></h1>
      <p className="mt-3 max-w-md text-lg lg:mt-5 lg:text-2xl">Final Year Projects from the first objective to the final report.</p>
    </div>
  </div>
);
