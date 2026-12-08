import { expect } from 'chai';
import { z } from 'zod';
import { AppError } from '../../src/errors/AppError';
import { normalizeError } from '../../src/middleware/errorHandler';

describe('normalizeError', () => {
  it('maps AppError to its status and code', () => {
    const { status, body } = normalizeError(AppError.notFound('Note not found'));
    expect(status).to.equal(404);
    expect(body.error).to.include({ code: 'NOT_FOUND', message: 'Note not found' });
  });

  it('maps ZodError to 400 with field details', () => {
    const result = z.object({ title: z.string().min(1, 'Title is required') }).safeParse({ title: '' });
    const { status, body } = normalizeError(result.error);
    expect(status).to.equal(400);
    expect(body.error.code).to.equal('VALIDATION_ERROR');
    expect(body.error.details).to.deep.equal([{ field: 'title', message: 'Title is required' }]);
  });

  it('maps malformed JSON to 400', () => {
    expect(normalizeError({ type: 'entity.parse.failed' }).status).to.equal(400);
  });

  it('maps MySQL duplicate key errors to 409', () => {
    expect(normalizeError({ code: 'ER_DUP_ENTRY' }).status).to.equal(409);
  });

  it('hides the details of unexpected errors', () => {
    const { status, body } = normalizeError(new Error('connection to 10.0.0.5 refused'));
    expect(status).to.equal(500);
    expect(body.error.message).to.not.include('10.0.0.5');
  });
});
