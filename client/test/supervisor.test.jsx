// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import App from '../src/App.jsx';
import { signIn, startServer } from './setup.js';

test('a supervisor must explain a change request, then the feedback is shown', async () => {
  const { db, addProject } = await startServer();
  addProject();
  db.exec("INSERT INTO objectives (project_id, text, status) VALUES (1, 'Build one website', 'submitted')");
  const user = userEvent.setup();
  render(<App />);
  await signIn(user, screen, 'Nawaz');
  await user.click(screen.getByRole('link', { name: 'Projects' }));
  await user.click(await screen.findByRole('link', { name: 'ResearchFlow' }));
  await user.click(await screen.findByRole('link', { name: 'Objectives' }));
  await screen.findByText('Build one website');
  expect(screen.queryByRole('button', { name: 'Add objective' })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Request changes' }));
  await screen.findByText(/Write a comment/);
  await user.type(screen.getByLabelText('Feedback to the student'), 'Name the users');
  await user.click(screen.getByRole('button', { name: 'Request changes' }));
  await screen.findByRole('list', { name: 'Supervisor feedback' });
  screen.getByText('Name the users');
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
});
