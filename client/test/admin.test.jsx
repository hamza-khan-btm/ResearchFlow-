// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import App from '../src/App.jsx';
import { signIn, startServer } from './setup.js';

test('an admin adds a department, a user and a project with a student', async () => {
  const { addUser } = await startServer();
  addUser('admin', 'Admin');
  addUser('supervisor', 'Nawaz');
  const user = userEvent.setup();
  render(<App />);
  await signIn(user, screen, 'Admin');

  await user.click(screen.getByRole('link', { name: 'Departments' }));
  await user.click(screen.getByRole('button', { name: 'Add department' }));
  await user.type(screen.getByLabelText('Name'), 'Computer Science');
  await user.click(screen.getByRole('button', { name: 'Save department' }));
  await screen.findByRole('cell', { name: 'Computer Science' });

  await user.click(screen.getByRole('link', { name: 'Users' }));
  await user.click(screen.getByRole('button', { name: 'Add user' }));
  await user.type(screen.getByLabelText('Full name'), 'Ali Khan');
  await user.type(screen.getByLabelText('Email'), 'ali@uni.test');
  await user.type(screen.getByLabelText('First password'), 'a good password');
  await screen.findByRole('option', { name: 'Computer Science' });
  await user.click(screen.getByRole('button', { name: 'Save user' }));
  await screen.findByRole('cell', { name: 'Ali Khan' });

  await user.click(screen.getByRole('link', { name: 'Projects' }));
  await user.click(screen.getByRole('button', { name: 'Add project' }));
  const dialog = within(screen.getByRole('dialog'));
  await user.type(dialog.getByLabelText('Title'), 'ResearchFlow');
  await user.selectOptions(await dialog.findByLabelText('Department'), 'Computer Science');
  await user.selectOptions(dialog.getByLabelText('Supervisor'), 'Nawaz');
  await user.click(dialog.getByRole('checkbox', { name: /Ali Khan/ }));
  await user.click(dialog.getByRole('button', { name: 'Save project' }));
  const row = (await screen.findByRole('link', { name: 'ResearchFlow' })).closest('tr');
  expect(row.textContent).toContain('Ali Khan');
  expect(row.textContent).toContain('Nawaz');
});
