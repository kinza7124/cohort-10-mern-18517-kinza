import type { Note, NoteInput } from '../types';
import { apiRequest } from './client';

export async function listNotes(search?: string, signal?: AbortSignal): Promise<Note[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  const { notes } = await apiRequest<{ notes: Note[] }>(`/notes${query}`, { signal });
  return notes;
}

export async function getNote(id: number, signal?: AbortSignal): Promise<Note> {
  const { note } = await apiRequest<{ note: Note }>(`/notes/${id}`, { signal });
  return note;
}

export async function createNote(input: NoteInput): Promise<Note> {
  const { note } = await apiRequest<{ note: Note }>('/notes', { method: 'POST', body: input });
  return note;
}

export async function updateNote(id: number, input: NoteInput): Promise<Note> {
  const { note } = await apiRequest<{ note: Note }>(`/notes/${id}`, { method: 'PUT', body: input });
  return note;
}

export async function deleteNote(id: number): Promise<void> {
  await apiRequest<void>(`/notes/${id}`, { method: 'DELETE' });
}
