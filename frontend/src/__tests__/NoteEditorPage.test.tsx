import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/client';
import * as notesApi from '../api/notes';
import type { RichTextEditorProps } from '../components/RichTextEditor';
import { NoteEditorPage } from '../pages/NoteEditorPage';
import { makeNote, renderAt } from './testUtils';

jest.mock('../api/notes');
// TipTap needs real browser layout APIs, so a textarea stands in for it here.
jest.mock('../components/RichTextEditor', () => ({
  RichTextEditor: ({ initialContent, onChange, label }: RichTextEditorProps) => (
    <textarea aria-label={label} defaultValue={initialContent} onChange={(e) => onChange(e.target.value)} />
  ),
}));
const mockedNotes = jest.mocked(notesApi);

describe('NoteEditorPage', () => {
  afterEach(() => jest.resetAllMocks());

  it('creates a new note and returns to the dashboard', async () => {
    mockedNotes.createNote.mockResolvedValue(makeNote());
    renderAt(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.type(screen.getByLabelText('Title'), '  Groceries ');
    await userEvent.type(screen.getByLabelText('Note content'), '<p>Milk</p>');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument();
    expect(screen.getByText('Note created')).toBeInTheDocument();
    expect(mockedNotes.createNote).toHaveBeenCalledWith({ title: 'Groceries', content: '<p>Milk</p>' });
  });

  it('requires a title', async () => {
    renderAt(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(mockedNotes.createNote).not.toHaveBeenCalled();
  });

  it('loads an existing note and saves changes', async () => {
    mockedNotes.getNote.mockResolvedValue(makeNote({ id: 5, title: 'Old title', content: '<p>Body</p>' }));
    mockedNotes.updateNote.mockResolvedValue(makeNote({ id: 5 }));
    renderAt(<NoteEditorPage />, { route: '/notes/5', path: '/notes/:id' });

    const title = await screen.findByLabelText('Title');
    expect(title).toHaveValue('Old title');
    expect(screen.getByLabelText('Note content')).toHaveValue('<p>Body</p>');

    await userEvent.clear(title);
    await userEvent.type(title, 'New title');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument();
    expect(mockedNotes.updateNote).toHaveBeenCalledWith(5, { title: 'New title', content: '<p>Body</p>' });
  });

  it('cancel with no changes goes straight back', async () => {
    renderAt(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('Dashboard screen')).toBeInTheDocument();
  });

  it('asks before discarding unsaved changes', async () => {
    renderAt(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.type(screen.getByLabelText('Title'), 'Draft');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText('Title')).toHaveValue('Draft');

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));

    expect(screen.getByText('Dashboard screen')).toBeInTheDocument();
    expect(mockedNotes.createNote).not.toHaveBeenCalled();
  });

  it('saves with Ctrl+S', async () => {
    mockedNotes.createNote.mockResolvedValue(makeNote());
    renderAt(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.type(screen.getByLabelText('Title'), 'Shortcut');
    await userEvent.keyboard('{Control>}s{/Control}');

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument();
    expect(mockedNotes.createNote).toHaveBeenCalledWith({ title: 'Shortcut', content: '' });
  });

  it('shows an error when the note cannot be found', async () => {
    mockedNotes.getNote.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Note not found'));
    renderAt(<NoteEditorPage />, { route: '/notes/99', path: '/notes/:id' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Note not found');
  });

  it('keeps the form and shows an error when saving fails', async () => {
    mockedNotes.createNote.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.'));
    renderAt(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.type(screen.getByLabelText('Title'), 'Draft');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.');
    expect(screen.getByLabelText('Title')).toHaveValue('Draft');
  });
});
