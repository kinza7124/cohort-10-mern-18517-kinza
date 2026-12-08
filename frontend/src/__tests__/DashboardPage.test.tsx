import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../api/auth';
import { ApiError } from '../api/client';
import * as notesApi from '../api/notes';
import { AuthProvider } from '../context/AuthContext';
import { DashboardPage } from '../pages/DashboardPage';
import { makeNote, renderAt, testUser } from './testUtils';

jest.mock('../api/auth');
jest.mock('../api/notes');
const mockedAuth = jest.mocked(authApi);
const mockedNotes = jest.mocked(notesApi);

function renderDashboard(): void {
  renderAt(
    <AuthProvider>
      <DashboardPage />
    </AuthProvider>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    mockedAuth.fetchCurrentUser.mockResolvedValue(testUser);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.resetAllMocks();
  });

  it('lists the user\'s notes with a plain-text preview', async () => {
    mockedNotes.listNotes.mockResolvedValue([makeNote(), makeNote({ id: 2, title: 'Work', content: '' })]);
    renderDashboard();

    const list = await screen.findByRole('list', { name: 'Notes' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Milk and eggs')).toBeInTheDocument();
    expect(screen.getByText('No content yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Groceries/ })).toHaveAttribute('href', '/notes/1');
  });

  it('shows an empty state with a create button', async () => {
    mockedNotes.listNotes.mockResolvedValue([]);
    renderDashboard();

    expect(await screen.findByText('You have no notes yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Write your first note' })).toHaveAttribute('href', '/notes/new');
  });

  it('searches after the user stops typing', async () => {
    jest.useFakeTimers();
    mockedNotes.listNotes.mockResolvedValue([]);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderDashboard();
    await screen.findByText('You have no notes yet.');

    await user.type(screen.getByRole('searchbox', { name: 'Search notes' }), 'milk');
    act(() => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => expect(mockedNotes.listNotes).toHaveBeenLastCalledWith('milk', expect.any(AbortSignal)));
    expect(await screen.findByRole('heading', { name: 'No notes match “milk”' })).toBeInTheDocument();
  });

  it('deletes a note after confirming in the dialog', async () => {
    mockedNotes.listNotes.mockResolvedValue([makeNote()]);
    mockedNotes.deleteNote.mockResolvedValue(undefined);
    renderDashboard();

    await userEvent.click(await screen.findByRole('button', { name: 'Delete note Groceries' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Delete this note?' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete note' }));

    expect(mockedNotes.deleteNote).toHaveBeenCalledWith(1);
    expect(await screen.findByText('You have no notes yet.')).toBeInTheDocument();
    expect(screen.getByText('Note deleted')).toBeInTheDocument();
  });

  it('keeps the note when the delete dialog is dismissed with Escape', async () => {
    mockedNotes.listNotes.mockResolvedValue([makeNote()]);
    renderDashboard();

    await userEvent.click(await screen.findByRole('button', { name: 'Delete note Groceries' }));
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(mockedNotes.deleteNote).not.toHaveBeenCalled();
    expect(screen.getByText('Groceries')).toBeInTheDocument();
  });

  it('sorts notes by title', async () => {
    mockedNotes.listNotes.mockResolvedValue([makeNote({ id: 1, title: 'Zebra' }), makeNote({ id: 2, title: 'apple' })]);
    renderDashboard();
    await screen.findByText('Zebra');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort notes' }), 'title');

    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(['apple', 'Zebra']);
  });

  it('shows an error with a retry button when loading fails', async () => {
    mockedNotes.listNotes.mockRejectedValueOnce(new ApiError(500, 'INTERNAL_SERVER_ERROR', 'Something went wrong'));
    mockedNotes.listNotes.mockResolvedValueOnce([makeNote()]);
    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Groceries')).toBeInTheDocument();
  });
});
