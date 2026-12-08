// Runs before any test file is loaded, so src/config/env.ts sees a valid test configuration.
process.env.NODE_ENV = 'test';
process.env.DB_USER = process.env.DB_USER ?? 'test';
process.env.DB_NAME = process.env.DB_NAME ?? 'notes_app_test';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
