// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import App from '../src/App.jsx';
import { signIn, startServer } from './setup.js';

test('a student records an experiment and the supervisor reads it', async () => {
  const { addProject } = await startServer();
  addProject();
  const user = userEvent.setup();
  render(<App />);
  await signIn(user, screen, 'Ali');
  await user.click(screen.getByRole('link', { name: 'My project' }));
  await user.click(await screen.findByRole('link', { name: 'Experiments' }));
  await user.click(screen.getByRole('button', { name: 'Add experiment' }));
  await user.type(screen.getByLabelText('Title'), 'Index test');
  await user.type(screen.getByLabelText('Method'), 'Query with an index');
  await user.click(screen.getByRole('button', { name: 'Save experiment' }));
  await screen.findByRole('heading', { name: 'Index test' });
  await user.click(screen.getByRole('button', { name: 'Edit' }));
  await user.type(screen.getByLabelText('Result'), 'Twice as fast');
  await user.click(screen.getByRole('button', { name: 'Save experiment' }));
  await screen.findByText('Twice as fast');

  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  await signIn(user, screen, 'Nawaz');
  window.history.pushState({}, '', '/projects/1/experiments');
  window.dispatchEvent(new PopStateEvent('popstate'));
  await screen.findByText('Twice as fast');
  expect(screen.queryByRole('button', { name: 'Add experiment' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
});
