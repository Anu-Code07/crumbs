import { act, render, screen } from '@testing-library/react-native';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import App from '../example/QuickStart';

const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');

test('the quick start runs', async () => {
  await render(<App />);
  await act(async () => {});
  expect(screen.getByText('Hello from the server')).toBeOnTheScreen();
  expect(screen.getByText('Your own React code')).toBeOnTheScreen();
});

test('the README shows the same code', () => {
  expect(read('README.md')).toContain(read('example/QuickStart.tsx').trim());
});
