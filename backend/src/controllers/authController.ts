import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE, currentUserId } from '../middleware/requireAuth';
import type { AuthService } from '../services/authService';
import { loginSchema, signupSchema } from '../validation/schemas';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly secureCookies: boolean,
  ) {}

  signup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = signupSchema.parse(req.body);
      const { user, token } = await this.authService.signup(input);
      res.cookie(AUTH_COOKIE, token, this.cookieOptions());
      res.status(201).json({ user });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = loginSchema.parse(req.body);
      const { user, token } = await this.authService.login(input);
      res.cookie(AUTH_COOKIE, token, this.cookieOptions());
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  logout = (req: Request, res: Response): void => {
    const { maxAge: _maxAge, ...clearOptions } = this.cookieOptions();
    res.clearCookie(AUTH_COOKIE, clearOptions);
    req.log.info({ userId: req.user?.sub }, 'User logged out');
    res.status(204).end();
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.authService.getProfile(currentUserId(req));
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'lax',
      path: '/',
      maxAge: ONE_DAY_MS,
    };
  }
}
