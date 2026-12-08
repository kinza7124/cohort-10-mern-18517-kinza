import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../errors/AppError';
import type { AuthService } from '../services/authService';

export const AUTH_COOKIE = 'notes_token';

/** Rejects the request with 401 unless it carries a valid session cookie (or Bearer token). */
export function requireAuth(authService: AuthService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    const header = req.headers.authorization;
    const bearer = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
    const token = cookies?.[AUTH_COOKIE] ?? bearer;

    if (!token) {
      next(AppError.unauthorized());
      return;
    }

    try {
      req.user = authService.verifyToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** Returns the authenticated user's id. Only call this behind requireAuth. */
export function currentUserId(req: Request): number {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  return req.user.sub;
}
