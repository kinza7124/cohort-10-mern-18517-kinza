import { createApp } from './app';
import { env, isProduction } from './config/env';
import { logger } from './config/logger';
import { pool } from './db/pool';
import { MySqlNoteRepository } from './repositories/noteRepository';
import { MySqlUserRepository } from './repositories/userRepository';

async function start(): Promise<void> {
  // Fail fast with a clear message if the database is unreachable.
  const connection = await pool.getConnection();
  connection.release();
  logger.info({ host: env.DB_HOST, database: env.DB_NAME }, 'Connected to MySQL');

  const app = createApp({
    userRepository: new MySqlUserRepository(pool),
    noteRepository: new MySqlNoteRepository(pool),
    logger,
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    corsOrigins: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    secureCookies: isProduction,
    trustProxy: env.TRUST_PROXY,
  });

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Notes API listening');
  });

  const shutdown = (signal: string): void => {
    logger.info({ signal }, 'Shutting down');
    server.close(() => {
      pool
        .end()
        .then(() => process.exit(0))
        .catch((error: unknown) => {
          logger.error({ err: error }, 'Error while closing the database pool');
          process.exit(1);
        });
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason: unknown) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
});
process.on('uncaughtException', (error: Error) => {
  logger.fatal({ err: error }, 'Uncaught exception, exiting');
  process.exit(1);
});

start().catch((error: unknown) => {
  logger.fatal({ err: error }, 'Failed to start server');
  process.exit(1);
});
