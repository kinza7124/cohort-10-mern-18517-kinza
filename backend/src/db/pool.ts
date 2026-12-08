import mysql, { type Pool } from 'mysql2/promise';
import { logger } from '../config/logger';
import { env } from '../config/env';

export const pool: Pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  allowPublicKeyRetrieval: env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
  dateStrings: false,
  timezone: 'Z',
});

// mysql2's `timezone: 'Z'` only affects how values are parsed. TIMESTAMP columns are returned
// in the session time zone, so pin every connection to UTC to keep the two in agreement.
pool.pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'", (error: Error | null) => {
    if (error) {
      logger.error({ err: error }, 'Failed to set MySQL session time zone to UTC');
    }
  });
});
