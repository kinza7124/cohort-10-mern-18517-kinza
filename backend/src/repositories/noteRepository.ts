import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { Note, NoteInput } from '../types/models';

export interface NoteRepository {
  findAllByUser(userId: number, search?: string): Promise<Note[]>;
  findByIdForUser(id: number, userId: number): Promise<Note | null>;
  create(userId: number, data: NoteInput): Promise<Note>;
  update(id: number, userId: number, data: NoteInput): Promise<Note | null>;
  delete(id: number, userId: number): Promise<boolean>;
}

interface NoteRow extends RowDataPacket {
  id: number;
  user_id: number;
  title: string;
  content: string;
  created_at: Date;
  updated_at: Date;
}

const NOTE_COLUMNS = 'id, user_id, title, content, created_at, updated_at';

export function mapNoteRow(row: NoteRow): Note {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Escapes LIKE wildcards so user input is matched literally. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/**
 * Every query is scoped by user_id, so one user can never read or change
 * another user's notes even if they guess an id.
 */
export class MySqlNoteRepository implements NoteRepository {
  constructor(private readonly db: Pick<Pool, 'execute'>) {}

  async findAllByUser(userId: number, search?: string): Promise<Note[]> {
    if (search) {
      const pattern = `%${escapeLike(search)}%`;
      const [rows] = await this.db.execute<NoteRow[]>(
        `SELECT ${NOTE_COLUMNS} FROM notes
         WHERE user_id = ? AND (title LIKE ? OR content LIKE ?)
         ORDER BY updated_at DESC, id DESC`,
        [userId, pattern, pattern],
      );
      return rows.map(mapNoteRow);
    }

    const [rows] = await this.db.execute<NoteRow[]>(
      `SELECT ${NOTE_COLUMNS} FROM notes WHERE user_id = ? ORDER BY updated_at DESC, id DESC`,
      [userId],
    );
    return rows.map(mapNoteRow);
  }

  async findByIdForUser(id: number, userId: number): Promise<Note | null> {
    const [rows] = await this.db.execute<NoteRow[]>(
      `SELECT ${NOTE_COLUMNS} FROM notes WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, userId],
    );
    return rows.length > 0 ? mapNoteRow(rows[0]) : null;
  }

  async create(userId: number, data: NoteInput): Promise<Note> {
    const [result] = await this.db.execute<ResultSetHeader>(
      'INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)',
      [userId, data.title, data.content],
    );
    const note = await this.findByIdForUser(result.insertId, userId);
    if (!note) {
      throw new Error(`Note ${result.insertId} was not found after insert`);
    }
    return note;
  }

  async update(id: number, userId: number, data: NoteInput): Promise<Note | null> {
    const [result] = await this.db.execute<ResultSetHeader>(
      'UPDATE notes SET title = ?, content = ? WHERE id = ? AND user_id = ?',
      [data.title, data.content, id, userId],
    );
    if (result.affectedRows === 0) {
      return null;
    }
    return this.findByIdForUser(id, userId);
  }

  async delete(id: number, userId: number): Promise<boolean> {
    const [result] = await this.db.execute<ResultSetHeader>(
      'DELETE FROM notes WHERE id = ? AND user_id = ?',
      [id, userId],
    );
    return result.affectedRows > 0;
  }
}
