import { readFile } from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../config/env';
import { logger } from '../config/logger';

/** Creates the database (if missing) and applies schema.sql. Safe to run repeatedly. */
async function migrate(): Promise<void> {
  const connection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    allowPublicKeyRetrieval: env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await connection.changeUser({ database: env.DB_NAME });
    const schema = await readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(schema);
    logger.info({ database: env.DB_NAME }, 'Database migration completed');
  } finally {
    await connection.end();
  }
}

migrate().catch((error: unknown) => {
  logger.fatal({ err: error }, 'Database migration failed');
  process.exitCode = 1;
});
