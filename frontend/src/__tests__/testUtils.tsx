import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import type { Note, User } from '../types';

export const testUser: User = {
  id: 1,
  name: 'Kinza',
  email: 'kinza@example.com',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
};

export function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 1,
    userId: 1,
    title: 'Groceries',
    content: '<p>Milk and <strong>eggs</strong></p>',
    createdAt: '2026-02-01T09:00:00.000Z',
    updatedAt: '2026-02-01T09:00:00.000Z',
    ...overrides,
  };
}

/** Renders `ui` at `path` with a few marker routes so tests can assert on navigation. */
export function renderAt(ui: ReactElement, { route = '/', path = '/' }: { route?: string; path?: string } = {}): RenderResult {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <Routes>
          <Route path={path} element={ui} />
          {path !== '/' && <Route path="/" element={<p>Dashboard screen</p>} />}
          {path !== '/login' && <Route path="/login" element={<p>Login screen</p>} />}
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}
