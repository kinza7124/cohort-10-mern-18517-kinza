<p align="center">
  <img src="docs/branding/logo-mark.svg" alt="Quillnote logo" width="88" height="88" />
</p>

<h1 align="center">Quillnote</h1>

<p align="center">
  A calm, private place to write and organise your notes.<br />
  Full-stack MERN-style app: <strong>React + Node.js/Express + MySQL</strong>, written in TypeScript.
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express%205-3c873a?logo=node.js&logoColor=white" />
  <img alt="MySQL 8" src="https://img.shields.io/badge/MySQL-8-00758f?logo=mysql&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" />
  <img alt="Tests" src="https://img.shields.io/badge/tests-Mocha%20%7C%20Jest-0f766e" />
</p>

![Quillnote dashboard](docs/screenshots/dashboard.png)

## Screenshots

| Log in | Sign up |
|---|---|
| ![Login screen](docs/screenshots/login.png) | ![Sign-up screen](docs/screenshots/signup.png) |

| Note editor | Search |
|---|---|
| ![Rich text note editor](docs/screenshots/editor.png) | ![Searching notes](docs/screenshots/search.png) |

| Delete confirmation | Profile |
|---|---|
| ![Delete confirmation dialog](docs/screenshots/delete-dialog.png) | ![Profile page](docs/screenshots/profile.png) |

**Dark mode** follows the operating system setting:

| Dashboard (dark) | Editor (dark) |
|---|---|
| ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) | ![Editor in dark mode](docs/screenshots/editor-dark.png) |

**Mobile:**

<p>
  <img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard on a phone" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-editor.png" alt="Note editor on a phone" width="260" />
</p>

## Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 19, TypeScript, Vite, React Router, TipTap (rich text), DOMPurify, Lucide icons |
| Backend  | Node.js, Express 5, TypeScript, MySQL 8 (`mysql2`), JWT in an httpOnly cookie, Zod validation |
| Logging  | Pino + pino-http (requests, responses, errors, user activity; secrets redacted) |
| Testing  | Mocha + Chai + Sinon + Supertest (backend), Jest + React Testing Library (frontend) |
| Quality  | ESLint (typescript-eslint), SonarQube, GitHub Actions CI, CodeRabbit |

## Features

- **Auth:** sign up, log in and log out. Passwords are hashed with bcrypt. The session is a JWT in an `httpOnly`, `SameSite=Lax` cookie, and login and sign-up are rate-limited.
- **Notes:** create, read, update and delete notes. Every query is scoped to the logged-in user, so you can't open someone else's note by guessing its id.
- **Rich text editor:** bold, italic, underline, strikethrough, headings, lists, quotes, code blocks, links, undo and redo. Note HTML is sanitized on the server (sanitize-html allow-list) and again before display (DOMPurify).
- **Search:** server-side search over note titles and content, with a debounced input. LIKE wildcards are escaped.
- **Polished UI:** sidebar layout, skeleton loading, toasts, a delete confirmation dialog, sorting, the `/` search shortcut, Ctrl+S to save, a prompt before discarding unsaved edits, dark mode, and a responsive layout down to phone size.
- **Accessible:** visible focus rings, labelled icon buttons, keyboard-friendly dialogs, a skip link and reduced-motion support.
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
    context/       AuthContext (session state), ToastContext (notifications)
    components/    route guards, layout, logo, NoteCard, RichTextEditor, dialog, form fields
    hooks/         useDocumentTitle
    pages/         Login, Signup, Dashboard, NoteEditor, Profile
    __tests__/     Jest + React Testing Library tests
docs/
  branding/        logo
  screenshots/     README screenshots
```

## Getting started

Prerequisites: Node.js 20.19+, 22.13+ or 24+, and MySQL 8. The quickest way to get MySQL is `docker compose up -d mysql`, which runs it on port **3307**.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # then set JWT_SECRET (DB settings already match docker compose)
npm run db:migrate          # creates the notes_app database and tables
npm run dev                 # http://localhost:5000
```

Using a MySQL you installed yourself? In `.env`, set `DB_PORT=3306`, your own `DB_USER` and `DB_PASSWORD`, and `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=false`. If the API runs behind a reverse proxy, set `TRUST_PROXY` (for example `1`) so rate limiting sees the real client IP.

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
