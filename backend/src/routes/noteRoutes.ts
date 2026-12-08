import { Router, type RequestHandler } from 'express';
import type { NoteController } from '../controllers/noteController';

export function noteRoutes(controller: NoteController, auth: RequestHandler): Router {
  const router = Router();
  router.use(auth);
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/:id', controller.get);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);
  return router;
}
