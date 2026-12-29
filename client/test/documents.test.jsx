// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { test } from 'vitest';
import App from '../src/App.jsx';
import { signIn, startServer } from './setup.js';

test('a supervisor approves the latest version of a document', async () => {
  const { db, addProject } = await startServer();
  addProject();
  db.exec(`
    INSERT INTO documents (project_id, title, type) VALUES (1, 'Chapter 3', 'methodology');
    INSERT INTO document_versions (document_id, version, original_name, stored_name, size, uploaded_by)
    VALUES (1, 1, 'old.pdf', 'a', 100, 1), (1, 2, 'new.pdf', 'b', 100, 1);`);
  const user = userEvent.setup();
  render(<App />);
  await signIn(user, screen, 'Nawaz');
  await user.click(screen.getByRole('link', { name: 'Projects' }));
  await user.click(await screen.findByRole('link', { name: 'ResearchFlow' }));
  await user.click(await screen.findByRole('link', { name: 'Documents' }));
  await screen.findByRole('link', { name: 'new.pdf' });
  screen.getByText('Replaced by a newer version');
  await user.click(screen.getByRole('button', { name: 'Approve' }));
  await screen.findByText('Approved');
});
