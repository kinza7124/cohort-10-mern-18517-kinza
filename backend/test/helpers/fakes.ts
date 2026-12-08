import pino, { type Logger } from 'pino';
import type { NoteRepository } from '../../src/repositories/noteRepository';
import type { UserRepository } from '../../src/repositories/userRepository';
import type { Note, NoteInput, User } from '../../src/types/models';

export const silentLogger: Logger = pino({ level: 'silent' });

export const TEST_JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';

/** In-memory UserRepository used by service and HTTP tests instead of MySQL. */
export class InMemoryUserRepository implements UserRepository {
  private users: User[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async findById(id: number): Promise<User | null> {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async create(data: { name: string; email: string; passwordHash: string }): Promise<User> {
    const now = new Date();
    const user: User = { id: this.nextId++, ...data, createdAt: now, updatedAt: now };
    this.users.push(user);
    return user;
  }
}

/** In-memory NoteRepository that mirrors the per-user scoping of the MySQL implementation. */
export class InMemoryNoteRepository implements NoteRepository {
  private notes: Note[] = [];
  private nextId = 1;

  async findAllByUser(userId: number, search?: string): Promise<Note[]> {
    const term = search?.toLowerCase();
    return this.notes
      .filter((note) => note.userId === userId)
      .filter((note) => !term || note.title.toLowerCase().includes(term) || note.content.toLowerCase().includes(term))
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || b.id - a.id);
  }

  async findByIdForUser(id: number, userId: number): Promise<Note | null> {
    return this.notes.find((note) => note.id === id && note.userId === userId) ?? null;
  }

  async create(userId: number, data: NoteInput): Promise<Note> {
    const now = new Date();
    const note: Note = { id: this.nextId++, userId, ...data, createdAt: now, updatedAt: now };
    this.notes.push(note);
    return note;
  }

  async update(id: number, userId: number, data: NoteInput): Promise<Note | null> {
    const note = await this.findByIdForUser(id, userId);
    if (!note) return null;
    Object.assign(note, data, { updatedAt: new Date() });
    return note;
  }

  async delete(id: number, userId: number): Promise<boolean> {
    const before = this.notes.length;
    this.notes = this.notes.filter((note) => !(note.id === id && note.userId === userId));
    return this.notes.length < before;
  }
}
