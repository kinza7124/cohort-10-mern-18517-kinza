import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be at most 100 characters'),
  email: z.email('Enter a valid email address').trim().max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email: z.email('Enter a valid email address').trim(),
  password: z.string().min(1, 'Password is required'),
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
