import { useState } from 'react';
import { api } from '../api.js';
import { Button, ErrorNote, Field, PageTitle } from '../components/ui.jsx';
import { useAction } from '../hooks.js';

export default function Account() {
  const [saved, setSaved] = useState(false);
  const action = useAction(async (form) => {
    setSaved(false);
    await api('POST', '/auth/password', Object.fromEntries(new FormData(form)));
    form.reset();
    setSaved(true);
  });
  return (
    <>
      <PageTitle>Change password</PageTitle>
      <form
        className="max-w-sm space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          action.run(event.currentTarget);
        }}
      >
        <Field label="Current password" name="current" type="password" autoComplete="current-password" required error={action.fields.current} />
        <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." error={action.fields.password} />
        <ErrorNote error={action.error} />
        <Button type="submit" busy={action.busy}>Save new password</Button>
        {saved && <p role="status" className="text-sm">Password changed. Other devices have been signed out.</p>}
      </form>
    </>
  );
}
