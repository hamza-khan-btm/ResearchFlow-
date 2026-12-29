// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import App from '../src/App.jsx';
import { signIn, startServer } from './setup.js';

test.each([
  ['Ali', 'Next milestones'],
  ['Nawaz', 'Waiting for your review'],
  ['Admin', 'Projects needing attention'],
])('dashboard of %s', async (name, heading) => {
  const { db, addUser, addProject } = await startServer();
  addProject();
  addUser('admin', 'Admin');
  db.exec("INSERT INTO milestones (project_id, title, due_date, status) VALUES (1, 'Design', '2020-01-01', 'submitted')");
  const user = userEvent.setup();
  render(<App />);
  await signIn(user, screen, name);
  await screen.findByRole('heading', { name: heading });
  if (name === 'Ali') return;
  await user.click(screen.getByRole('link', { name: 'Report' }));
  const row = (await screen.findByRole('link', { name: 'ResearchFlow' })).closest('tr');
  expect(row.textContent).toContain('0 of 1');
});
