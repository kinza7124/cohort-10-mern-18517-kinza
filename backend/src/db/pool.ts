import mysql, { type Pool } from 'mysql2/promise';
import type { Logger } from 'pino';
import { env } from '../config/env';
import { logger } from '../config/logger';

export const UTC_SESSION_SQL = "SET time_zone = '+00:00'";

/** The parts of a raw mysql2 pool connection that session setup needs. */
export interface SessionConnection {
  query(sql: string, callback: (error: Error | null) => void): unknown;
  destroy(): void;
}

export interface ConnectionEvents {
  on(event: 'connection', listener: (connection: SessionConnection) => void): unknown;
}

/**
 * Pins every new pooled connection to UTC. mysql2's `timezone: 'Z'` only changes how values
 * are parsed, while MySQL returns TIMESTAMP columns in the session time zone, so the two must
 * agree. If the setup query fails, the connection is destroyed: queries already waiting on it
 * reject instead of running with the wrong time zone, and the pool opens a new connection next time.
 */
export function enforceUtcSessions(events: ConnectionEvents, log: Logger, sql: string = UTC_SESSION_SQL): void {
  events.on('connection', (connection) => {
    connection.query(sql, (error) => {
      if (error) {
        log.error({ err: error }, 'Could not set MySQL session time zone to UTC; discarding connection');
        connection.destroy();
      }
    });
  });
}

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

enforceUtcSessions(pool.pool as unknown as ConnectionEvents, logger);
