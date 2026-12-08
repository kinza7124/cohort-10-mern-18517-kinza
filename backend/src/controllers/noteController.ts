import type { NextFunction, Request, Response } from 'express';
import { currentUserId } from '../middleware/requireAuth';
import type { NoteService } from '../services/noteService';
import { noteIdSchema, noteInputSchema, noteListQuerySchema } from '../validation/schemas';

export class NoteController {
  constructor(private readonly noteService: NoteService) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { search } = noteListQuerySchema.parse(req.query);
      const notes = await this.noteService.list(currentUserId(req), search);
      res.status(200).json({ notes });
    } catch (error) {
      next(error);
    }
  };

  get = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = noteIdSchema.parse(req.params);
      const note = await this.noteService.get(currentUserId(req), id);
      res.status(200).json({ note });
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = noteInputSchema.parse(req.body);
      const note = await this.noteService.create(currentUserId(req), input);
      res.status(201).json({ note });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = noteIdSchema.parse(req.params);
      const input = noteInputSchema.parse(req.body);
      const note = await this.noteService.update(currentUserId(req), id, input);
      res.status(200).json({ note });
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = noteIdSchema.parse(req.params);
      await this.noteService.remove(currentUserId(req), id);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}
