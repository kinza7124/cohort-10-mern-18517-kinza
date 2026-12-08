export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

/** User data that is safe to send to the client. */
export type PublicUser = Omit<User, 'passwordHash'>;

export interface Note {
  id: number;
  userId: number;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface NoteInput {
  title: string;
  content: string;
}

export interface AuthTokenPayload {
  sub: number;
  email: string;
}
