import { expect } from 'chai';
import jwt from 'jsonwebtoken';
import sinon from 'sinon';
import { AppError } from '../../src/errors/AppError';
import { AuthService, toPublicUser } from '../../src/services/authService';
import { InMemoryUserRepository, silentLogger, TEST_JWT_SECRET } from '../helpers/fakes';

describe('AuthService', () => {
  let users: InMemoryUserRepository;
  let service: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    service = new AuthService(users, { jwtSecret: TEST_JWT_SECRET, jwtExpiresIn: '1h', saltRounds: 4 }, silentLogger);
  });

  afterEach(() => sinon.restore());

  describe('signup', () => {
    it('creates a user with a hashed password and returns a token', async () => {
      const result = await service.signup({ name: 'Kinza', email: 'Kinza@Example.com', password: 'secret123' });

      expect(result.user).to.include({ name: 'Kinza', email: 'kinza@example.com' });
      expect(result.user).to.not.have.property('passwordHash');
      const stored = await users.findByEmail('kinza@example.com');
      expect(stored?.passwordHash).to.be.a('string').and.not.equal('secret123');
      expect(service.verifyToken(result.token)).to.deep.equal({ sub: stored?.id, email: 'kinza@example.com' });
    });

    it('rejects a duplicate email with 409', async () => {
      await service.signup({ name: 'A', email: 'dup@example.com', password: 'secret123' });

      try {
        await service.signup({ name: 'B', email: 'DUP@example.com', password: 'secret123' });
        expect.fail('expected signup to throw');
      } catch (error) {
        expect(error).to.be.instanceOf(AppError);
        expect((error as AppError).statusCode).to.equal(409);
      }
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await service.signup({ name: 'Kinza', email: 'kinza@example.com', password: 'secret123' });
    });

    it('returns the user and a token for valid credentials', async () => {
      const result = await service.login({ email: 'KINZA@example.com', password: 'secret123' });
      expect(result.user.email).to.equal('kinza@example.com');
      expect(result.token).to.be.a('string');
    });

    it('rejects a wrong password with 401', async () => {
      try {
        await service.login({ email: 'kinza@example.com', password: 'wrong-password1' });
        expect.fail('expected login to throw');
      } catch (error) {
        expect((error as AppError).statusCode).to.equal(401);
        expect((error as AppError).message).to.equal('Invalid email or password');
      }
    });

    it('rejects an unknown email with the same 401 message', async () => {
      try {
        await service.login({ email: 'nobody@example.com', password: 'secret123' });
        expect.fail('expected login to throw');
      } catch (error) {
        expect((error as AppError).statusCode).to.equal(401);
        expect((error as AppError).message).to.equal('Invalid email or password');
      }
    });
  });

  describe('verifyToken', () => {
    it('rejects a token signed with a different secret', () => {
      const forged = jwt.sign({ email: 'x@example.com' }, 'another-secret-that-is-long-enough!!', { subject: '1' });
      expect(() => service.verifyToken(forged)).to.throw(AppError, 'Invalid or expired session');
    });

    it('rejects an expired token', () => {
      const expired = jwt.sign({ email: 'x@example.com' }, TEST_JWT_SECRET, { subject: '1', expiresIn: -10 });
      expect(() => service.verifyToken(expired)).to.throw(AppError);
    });

    it('rejects a token without a numeric subject', () => {
      const bad = jwt.sign({ email: 'x@example.com' }, TEST_JWT_SECRET, { subject: 'abc' });
      expect(() => service.verifyToken(bad)).to.throw(AppError);
    });
  });

  describe('getProfile', () => {
    it('returns 401 when the user no longer exists', async () => {
      try {
        await service.getProfile(999);
        expect.fail('expected getProfile to throw');
      } catch (error) {
        expect((error as AppError).statusCode).to.equal(401);
      }
    });
  });

  it('toPublicUser strips the password hash', () => {
    const now = new Date();
    const result = toPublicUser({ id: 1, name: 'A', email: 'a@b.c', passwordHash: 'hash', createdAt: now, updatedAt: now });
    expect(result).to.deep.equal({ id: 1, name: 'A', email: 'a@b.c', createdAt: now, updatedAt: now });
  });
});
