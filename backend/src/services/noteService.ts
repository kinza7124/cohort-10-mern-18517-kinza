import type { Logger } from 'pino';
import { AppError } from '../errors/AppError';
import type { NoteRepository } from '../repositories/noteRepository';
import type { Note, NoteInput } from '../types/models';
import { sanitizeNoteContent } from '../utils/sanitize';

export class NoteService {
  constructor(
    private readonly notes: NoteRepository,
    private readonly logger: Logger,
  ) {}

  async list(userId: number, search?: string): Promise<Note[]> {
    const term = search?.trim();
    return this.notes.findAllByUser(userId, term || undefined);
  }

  async get(userId: number, noteId: number): Promise<Note> {
    const note = await this.notes.findByIdForUser(noteId, userId);
    if (!note) {
      throw AppError.notFound('Note not found');
    }
    return note;
  }

  async create(userId: number, input: NoteInput): Promise<Note> {
    const note = await this.notes.create(userId, this.clean(input));
    this.logger.info({ userId, noteId: note.id }, 'Note created');
    return note;
  }

  async update(userId: number, noteId: number, input: NoteInput): Promise<Note> {
    const note = await this.notes.update(noteId, userId, this.clean(input));
    if (!note) {
      throw AppError.notFound('Note not found');
    }
    this.logger.info({ userId, noteId }, 'Note updated');
    return note;
  }

  async remove(userId: number, noteId: number): Promise<void> {
    const deleted = await this.notes.delete(noteId, userId);
    if (!deleted) {
      throw AppError.notFound('Note not found');
    }
    this.logger.info({ userId, noteId }, 'Note deleted');
  }

  private clean(input: NoteInput): NoteInput {
    return { title: input.title.trim(), content: sanitizeNoteContent(input.content) };
  }
}
