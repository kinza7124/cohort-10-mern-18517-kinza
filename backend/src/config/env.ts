import 'dotenv/config';
import { z } from 'zod';

// Formats accepted by jsonwebtoken's `expiresIn`: seconds ("3600") or a number with a unit ("15m", "12h", "1d", "7 days").
const DURATION_PATTERN = /^\d+(\.\d+)?(\s*(ms|s|sec|secs|seconds?|m|min|mins|minutes?|h|hrs?|hours?|d|days?|w|weeks?|y|yrs?|years?))?$/i;

/**
 * Express "trust proxy" setting. "false" (default) uses the socket address, so clients
 * cannot spoof their IP with X-Forwarded-For. Use a hop count ("1") or a list of proxy
 * addresses/subnets ("loopback, 10.0.0.0/8") only when the app runs behind a proxy.
 */
const trustProxySchema = z
  .string()
  .trim()
  .default('false')
  .transform((value): boolean | number | string => {
    if (value === 'false' || value === '') return false;
    if (value === 'true') return true;
    if (/^\d+$/.test(value)) return Number(value);
    return value;
  });

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z
    .string()
    .regex(/^[A-Za-z0-9_$]{1,64}$/, 'DB_NAME may only contain letters, digits, _ and $ (max 64 characters)')
    .default('notes_app'),
  // Only for local MySQL 8.4+ without TLS (e.g. the Docker container). Keep false in production.
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z
    .string()
    .trim()
    .regex(DURATION_PATTERN, 'JWT_EXPIRES_IN must be a duration such as "15m", "12h" or "1d"')
    .default('1d'),
  TRUST_PROXY: trustProxySchema,
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

/** Validates raw environment variables. Throws a readable error listing every problem. */
export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  return parsed.data;
}

export const env: Env = parseEnv(process.env);
export const isProduction = env.NODE_ENV === 'production';
