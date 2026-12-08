import { Router, type RequestHandler } from 'express';
import type { AuthController } from '../controllers/authController';

export function authRoutes(controller: AuthController, auth: RequestHandler, limiter: RequestHandler): Router {
  const router = Router();
  router.post('/signup', limiter, controller.signup);
  router.post('/login', limiter, controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', auth, controller.me);
  return router;
}
