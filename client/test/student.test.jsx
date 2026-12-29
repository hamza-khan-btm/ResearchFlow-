// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import App from '../src/App.jsx';
import { signIn, startServer } from './setup.js';

test('a student submits an objective and a weekly update', async () => {
  const { addProject } = await startServer();
  addProject();
  const user = userEvent.setup();
  render(<App />);
  await signIn(user, screen, 'Ali');
  await user.click(screen.getByRole('link', { name: 'My project' }));
  await user.click(await screen.findByRole('link', { name: 'Objectives' }));
  await user.click(screen.getByRole('button', { name: 'Add objective' }));
  await user.type(screen.getByLabelText('Objective'), 'Build one website');
  await user.click(screen.getByRole('button', { name: 'Save objective' }));
  await screen.findByText('Build one website');
  await user.click(screen.getByRole('button', { name: 'Submit for approval' }));
  await screen.findByText('Waiting for review');
  expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();

  await user.click(screen.getByRole('link', { name: 'Weekly updates' }));
  await user.click(screen.getByRole('button', { name: 'Add weekly update' }));
  await user.type(screen.getByLabelText('Work done'), 'Database schema');
  await user.click(screen.getByRole('button', { name: 'Save update' }));
  await screen.findByText('Database schema');
});
