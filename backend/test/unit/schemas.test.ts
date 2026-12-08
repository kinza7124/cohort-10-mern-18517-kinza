import { expect } from 'chai';
import { loginSchema, signupSchema } from '../../src/validation/schemas';

describe('request schemas', () => {
  it('trims email addresses before validating them', () => {
    const parsed = signupSchema.parse({ name: 'Ada', email: '  ada@example.com ', password: 'secret123' });
    expect(parsed.email).to.equal('ada@example.com');
    expect(loginSchema.parse({ email: ' ada@example.com ', password: 'x' }).email).to.equal('ada@example.com');
  });

  it('rejects passwords longer than 72 bytes, counting multi-byte characters', () => {
    const password = `${'é'.repeat(36)}A1`; // 38 characters, 74 bytes
    const signup = signupSchema.safeParse({ name: 'Ada', email: 'ada@example.com', password });
    const login = loginSchema.safeParse({ email: 'ada@example.com', password });

    expect(signup.success).to.equal(false);
    expect(login.success).to.equal(false);
    expect(signup.error?.issues[0]?.message).to.equal('Password is too long (maximum 72 bytes)');
  });

  it('accepts a 72-byte password', () => {
    const password = `${'a'.repeat(70)}1b`;
    expect(signupSchema.safeParse({ name: 'Ada', email: 'ada@example.com', password }).success).to.equal(true);
  });
});
