import { hasErrors, validateLogin, validateNoteTitle, validateSignup } from '../utils/validation';

describe('validateLogin', () => {
  it('accepts valid input', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });

  it('flags a bad email and an empty password', () => {
    expect(validateLogin({ email: 'nope', password: '' })).toEqual({
      email: 'Enter a valid email address',
      password: 'Password is required',
    });
  });
});

describe('validateSignup', () => {
  const valid = { name: 'Kinza', email: 'k@example.com', password: 'secret123', confirmPassword: 'secret123' };

  it('accepts valid input', () => {
    expect(hasErrors(validateSignup(valid))).toBe(false);
  });

  it.each([
    ['short', 'Password must be at least 8 characters'],
    ['abcdefgh', 'Password must contain a letter and a number'],
    ['12345678', 'Password must contain a letter and a number'],
  ])('rejects the password %p', (password, message) => {
    expect(validateSignup({ ...valid, password, confirmPassword: password }).password).toBe(message);
  });

  it('requires matching passwords and a name', () => {
    const errors = validateSignup({ ...valid, name: '  ', confirmPassword: 'different1' });
    expect(errors.name).toBe('Name is required');
    expect(errors.confirmPassword).toBe('Passwords do not match');
  });
});

describe('validateNoteTitle', () => {
  it('requires a non-blank title of at most 200 characters', () => {
    expect(validateNoteTitle('   ')).toBe('Title is required');
    expect(validateNoteTitle('a'.repeat(201))).toBe('Title must be at most 200 characters');
    expect(validateNoteTitle('Hello')).toBeUndefined();
  });
});
