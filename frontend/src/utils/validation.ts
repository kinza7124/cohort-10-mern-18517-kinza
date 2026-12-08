export type FormErrors<T extends string> = Partial<Record<T, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(values: { email: string; password: string }): FormErrors<'email' | 'password'> {
  const errors: FormErrors<'email' | 'password'> = {};
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (!values.password) errors.password = 'Password is required';
  return errors;
}

export function validateSignup(values: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): FormErrors<'name' | 'email' | 'password' | 'confirmPassword'> {
  const errors: FormErrors<'name' | 'email' | 'password' | 'confirmPassword'> = {};
  if (!values.name.trim()) errors.name = 'Name is required';
  else if (values.name.trim().length > 100) errors.name = 'Name must be at most 100 characters';

  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address';

  if (values.password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (values.password.length > 72) errors.password = 'Password must be at most 72 characters';
  else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = 'Password must contain a letter and a number';
  }

  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function validateNoteTitle(title: string): string | undefined {
  const trimmed = title.trim();
  if (!trimmed) return 'Title is required';
  if (trimmed.length > 200) return 'Title must be at most 200 characters';
  return undefined;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}
