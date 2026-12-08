import { randomUUID } from 'node:crypto';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import { AuthController } from './controllers/authController';
import { NoteController } from './controllers/noteController';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requireAuth } from './middleware/requireAuth';
import type { NoteRepository } from './repositories/noteRepository';
import type { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/authRoutes';
import { noteRoutes } from './routes/noteRoutes';
import { AuthService } from './services/authService';
import { NoteService } from './services/noteService';

export interface AppDependencies {
  userRepository: UserRepository;
  noteRepository: NoteRepository;
  logger: Logger;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  secureCookies: boolean;
  /** Lowered in tests so password hashing stays fast. */
  saltRounds?: number;
  /** Max auth attempts per IP per 15 minutes. */
  authRateLimit?: number;
  /** Express "trust proxy" setting. Defaults to false so X-Forwarded-For cannot be spoofed. */
  trustProxy?: boolean | number | string;
}

/** Builds the Express app. Dependencies are injected so tests can swap in fakes. */
export function createApp(deps: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', deps.trustProxy ?? false);

  app.use(
    pinoHttp({
      logger: deps.logger,
      genReqId: (req, res) => {
        const incoming = req.headers['x-request-id'];
        const id = typeof incoming === 'string' && incoming.length <= 100 ? incoming : randomUUID();
        res.setHeader('x-request-id', id);
        return id;
      },
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      customProps: (req) => ({ userId: req.user?.sub }),
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: deps.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const authService = new AuthService(
    deps.userRepository,
    { jwtSecret: deps.jwtSecret, jwtExpiresIn: deps.jwtExpiresIn, saltRounds: deps.saltRounds },
    deps.logger,
  );
  const noteService = new NoteService(deps.noteRepository, deps.logger);
  const auth = requireAuth(authService);
  const authLimiter: RequestHandler = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: deps.authRateLimit ?? 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Please try again later.' } },
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(new AuthController(authService, deps.secureCookies), auth, authLimiter));
  app.use('/api/notes', noteRoutes(new NoteController(noteService), auth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
