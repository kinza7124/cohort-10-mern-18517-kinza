import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { User } from '../types/models';

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
  create(data: { name: string; email: string; passwordHash: string }): Promise<User>;
}

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

const USER_COLUMNS = 'id, name, email, password_hash, created_at, updated_at';

export function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class MySqlUserRepository implements UserRepository {
  constructor(private readonly db: Pick<Pool, 'execute'>) {}

  async findByEmail(email: string): Promise<User | null> {
    const [rows] = await this.db.execute<UserRow[]>(
      `SELECT ${USER_COLUMNS} FROM users WHERE email = ? LIMIT 1`,
      [email],
    );
    return rows.length > 0 ? mapUserRow(rows[0]) : null;
  }

  async findById(id: number): Promise<User | null> {
    const [rows] = await this.db.execute<UserRow[]>(
      `SELECT ${USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
      [id],
    );
    return rows.length > 0 ? mapUserRow(rows[0]) : null;
  }

  async create(data: { name: string; email: string; passwordHash: string }): Promise<User> {
    const [result] = await this.db.execute<ResultSetHeader>(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [data.name, data.email, data.passwordHash],
    );
    const user = await this.findById(result.insertId);
    if (!user) {
      throw new Error(`User ${result.insertId} was not found after insert`);
    }
    return user;
  }
}
