# Notes App (MERN: Node.js + React + MySQL)

A full-stack notes app. Users sign up, log in and keep private notes with rich text formatting.

| Layer    | Tech |
|----------|------|
| Frontend | React 19, TypeScript, Vite, React Router, TipTap (rich text), DOMPurify |
| Backend  | Node.js, Express 5, TypeScript, MySQL 8 (`mysql2`), JWT in an httpOnly cookie, Zod validation |
| Logging  | Pino + pino-http (requests, responses, errors, user activity; secrets redacted) |
| Testing  | Mocha + Chai + Sinon + Supertest (backend), Jest + React Testing Library (frontend) |
| Quality  | ESLint (typescript-eslint), SonarQube, GitHub Actions CI, CodeRabbit |

## Features

- **Auth:** sign up, log in and log out. Passwords are hashed with bcrypt. The session is a JWT in an `httpOnly`, `SameSite=Lax` cookie, and login and sign-up are rate-limited.
- **Notes:** create, read, update and delete notes. Every query is scoped to the logged-in user, so you can't open someone else's note by guessing its id.
- **Rich text editor:** bold, italic, underline, strikethrough, headings, lists, quotes, code blocks, links, undo and redo. Note HTML is sanitized on the server (sanitize-html allow-list) and again before display (DOMPurify).
- **Search:** server-side search over note titles and content, with a debounced input. LIKE wildcards are escaped.
- **Dashboard, editor and profile screens:** loading, empty and error states, inline delete confirmation, and accessible forms.
- **Global error handling:** one Express error middleware turns every error into a consistent JSON shape, `{ "error": { "code", "message", "details?" } }`, and logs it with Pino. Unexpected errors never leak internal details to the client.

## Project structure

```
backend/
  src/
    config/        env validation (zod) and the Pino logger
    db/            MySQL pool, schema.sql, migrate script
    repositories/  data access layer (SQL)
    services/      business logic (auth, notes)
    controllers/   HTTP handlers
    routes/        Express routers
    middleware/    requireAuth, global error handler, 404 handler
    validation/    request schemas
    app.ts         builds the Express app (dependencies are injected, so tests use in-memory fakes)
    server.ts      entry point
  test/            unit tests (services, repositories, error handling) and HTTP integration tests
frontend/
  src/
    api/           fetch client and API calls
    context/       AuthContext (session state)
    components/    route guards, layout, NoteCard, RichTextEditor, form fields
    pages/         Login, Signup, Dashboard, NoteEditor, Profile
    __tests__/     Jest + React Testing Library tests
```

## Getting started

Prerequisites: Node.js 20 or later, and MySQL 8. Either use a local MySQL install or run `docker compose up -d mysql`, which exposes MySQL on port **3307**.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # then set DB_PASSWORD and JWT_SECRET (and DB_PORT=3307 if you use Docker)
npm run db:migrate          # creates the notes_app database and tables
npm run dev                 # http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to the backend)
```

## Scripts

| Where    | Command                 | What it does |
|----------|-------------------------|--------------|
| backend  | `npm run dev`           | Starts the API with hot reload |
| backend  | `npm test`              | Runs the Mocha/Chai tests (no database needed) |
| backend  | `npm run test:coverage` | Runs the tests and writes an lcov report (c8) |
| backend  | `npm run lint` / `typecheck` | Runs ESLint / the TypeScript compiler |
| backend  | `npm run db:migrate`    | Applies `src/db/schema.sql` |
| frontend | `npm run dev`           | Starts the Vite dev server |
| frontend | `npm test`              | Runs the Jest tests |
| frontend | `npm run test:coverage` | Runs the tests and writes an lcov report |
| frontend | `npm run build`         | Type-checks and builds for production |

## API

All note routes require authentication. Errors always come back as `{ "error": { "code", "message", "details?" } }`.

| Method | Route               | Body / query                  | Success |
|--------|---------------------|-------------------------------|---------|
| POST   | `/api/auth/signup`  | `{ name, email, password }`   | 201 `{ user }` and sets the cookie |
| POST   | `/api/auth/login`   | `{ email, password }`         | 200 `{ user }` and sets the cookie |
| POST   | `/api/auth/logout`  | –                             | 204 and clears the cookie |
| GET    | `/api/auth/me`      | –                             | 200 `{ user }` |
| GET    | `/api/notes`        | `?search=term` (optional)     | 200 `{ notes }` |
| GET    | `/api/notes/:id`    | –                             | 200 `{ note }` |
| POST   | `/api/notes`        | `{ title, content }`          | 201 `{ note }` |
| PUT    | `/api/notes/:id`    | `{ title, content }`          | 200 `{ note }` |
| DELETE | `/api/notes/:id`    | –                             | 204 |
| GET    | `/api/health`       | –                             | 200 `{ status: "ok" }` |

## Database schema

`users (id, name, email UNIQUE, password_hash, created_at, updated_at)`
`notes (id, user_id → users.id ON DELETE CASCADE, title, content MEDIUMTEXT, created_at, updated_at)`, indexed on `(user_id, updated_at)`

See [`backend/src/db/schema.sql`](backend/src/db/schema.sql).

## SonarQube

```bash
docker compose --profile sonar up -d sonarqube      # http://localhost:9000 (default login admin/admin)
(cd backend && npm run test:coverage)
(cd frontend && npm run test:coverage)
npx sonar-scanner -Dsonar.token=<token from SonarQube>
```

The settings are in [`sonar-project.properties`](sonar-project.properties). The scanner reads both lcov coverage reports and both tsconfig files.

## Git workflow

- `main` is for releases and `develop` is for integration. Features are built on their own branches and merged through pull requests.
- GitHub Actions runs lint, type checks, tests and the frontend build on every pull request, and CodeRabbit reviews it.
