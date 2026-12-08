import type { AuthTokenPayload } from './models';

declare global {
  namespace Express {
    interface Request {
      /** Set by the requireAuth middleware once the JWT has been verified. */
      user?: AuthTokenPayload;
    }
  }
}

export {};
