// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import App from '../src/App.jsx';
import { signIn, startServer } from './setup.js';

test('a student adds a milestone, a past one is marked overdue', async () => {
  const { addProject } = await startServer();
  addProject();
  const user = userEvent.setup();
  render(<App />);
  await signIn(user, screen, 'Ali');
  await user.click(screen.getByRole('link', { name: 'My project' }));
  await user.click(await screen.findByRole('link', { name: 'Milestones' }));
  await user.click(screen.getByRole('button', { name: 'Add milestone' }));
  await user.type(screen.getByLabelText('Title'), 'Database design');
  fireEvent.change(screen.getByLabelText('Due date'), { target: { value: '2020-01-05' } });
  await user.click(screen.getByRole('button', { name: 'Save milestone' }));
  expect((await screen.findByText(/Due 5 Jan 2020/)).textContent).toContain('overdue');
});
