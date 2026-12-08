import { z } from 'zod';

// bcrypt only uses the first 72 bytes of a password, and non-ASCII characters take several bytes.
const BCRYPT_MAX_BYTES = 72;
const fitsBcrypt = (value: string): boolean => Buffer.byteLength(value, 'utf8') <= BCRYPT_MAX_BYTES;
const PASSWORD_TOO_LONG = 'Password is too long (maximum 72 bytes)';

const email = z.string().trim().pipe(z.email('Enter a valid email address').max(255, 'Email must be at most 255 characters'));

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be at most 100 characters'),
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine(fitsBcrypt, PASSWORD_TOO_LONG)
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required').refine(fitsBcrypt, PASSWORD_TOO_LONG),
});

export const noteInputSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title must be at most 200 characters'),
  // MEDIUMTEXT holds ~16 MB; cap well below that (and below the JSON body limit).
  content: z.string().max(500_000, 'Note content is too long').default(''),
});

export const noteIdSchema = z.object({
  id: z.coerce.number().int().positive('Note id must be a positive integer'),
});

export const noteListQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
