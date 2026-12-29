import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

// Loads a path and keeps the old data on screen while reloading it.
export function useLoad(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [round, setRound] = useState(0);
  const reload = useCallback(() => setRound((n) => n + 1), []);

  useEffect(() => {
    let current = true;
    api('GET', path).then(
      (data) => current && setState({ path, data, error: null }),
      (error) => current && setState({ path, data: null, error }),
    );
    return () => {
      current = false;
    };
  }, [path, round]);

  const fresh = state.path === path;
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, reload };
}

// Scrolls a sideways menu so that the link of the open page is in view (phones).
export function useShowActive(pathname) {
  const ref = useRef(null);
  useEffect(() => {
    const menu = ref.current;
    const active = menu.querySelector('[aria-current="page"]');
    if (active) menu.scrollLeft = active.offsetLeft - (menu.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);
  return ref;
}

// Runs one request at a time and keeps its error for the form.
export function useAction(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function run(...args) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action(...args);
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error, fields: error?.fields ?? {} };
}
