import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Logger } from 'pino';
import { AppError } from '../errors/AppError';
import type { UserRepository } from '../repositories/userRepository';
import type { AuthTokenPayload, PublicUser, User } from '../types/models';

export interface AuthServiceOptions {
  jwtSecret: string;
  jwtExpiresIn: string;
  saltRounds?: number;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

// Compared against when the email is unknown, so a failed login takes the same
// time whether or not the account exists (prevents user enumeration by timing).
const DUMMY_HASH = '$2b$12$Sjlirv9RmzYaM0MAT18sOeOstPw2QEHF33un6AWs9I2qerfpvW/X6';

export class AuthService {
  private readonly saltRounds: number;

  constructor(
    private readonly users: UserRepository,
    private readonly options: AuthServiceOptions,
    private readonly logger: Logger,
  ) {
    this.saltRounds = options.saltRounds ?? 12;
  }

  async signup(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, this.saltRounds);
    const user = await this.users.create({ name: input.name, email, passwordHash });
    this.logger.info({ userId: user.id }, 'User signed up');

    return { user: toPublicUser(user), token: this.signToken(user) };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    const user = await this.users.findByEmail(email);
    const passwordMatches = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !passwordMatches) {
      this.logger.warn({ email }, 'Failed login attempt');
      throw AppError.unauthorized('Invalid email or password');
    }

    this.logger.info({ userId: user.id }, 'User logged in');
    return { user: toPublicUser(user), token: this.signToken(user) };
  }

  async getProfile(userId: number): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw AppError.unauthorized('Account no longer exists');
    }
    return toPublicUser(user);
  }

  verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.options.jwtSecret, { algorithms: ['HS256'] });
      if (typeof decoded === 'string' || typeof decoded.sub !== 'string' || typeof decoded.email !== 'string') {
        throw new Error('Malformed token payload');
      }
      const id = Number(decoded.sub);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Malformed token subject');
      }
      return { sub: id, email: decoded.email };
    } catch {
      throw AppError.unauthorized('Invalid or expired session');
    }
  }

  private signToken(user: User): string {
    return jwt.sign({ email: user.email }, this.options.jwtSecret, {
      subject: String(user.id),
      algorithm: 'HS256',
      expiresIn: this.options.jwtExpiresIn as SignOptions['expiresIn'],
    });
  }
}
