import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError';

export interface ErrorResponseBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

interface HttpLikeError {
  status?: number;
  statusCode?: number;
  type?: string;
  code?: string;
}

/** Converts any thrown value into a known status code, error code and safe message. */
export function normalizeError(err: unknown): { status: number; body: ErrorResponseBody } {
  if (err instanceof AppError) {
    return {
      status: err.statusCode,
      body: { error: { code: err.code, message: err.message, details: err.details } },
    };
  }

  if (err instanceof ZodError) {
    return {
      status: 400,
      body: {
        error: {
          code: 'VALIDATION_ERROR',
          message: err.issues[0]?.message ?? 'Invalid request',
          details: err.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
        },
      },
    };
  }

  const httpError = (typeof err === 'object' && err !== null ? err : {}) as HttpLikeError;

  if (httpError.type === 'entity.parse.failed') {
    return { status: 400, body: { error: { code: 'BAD_REQUEST', message: 'Malformed JSON body' } } };
  }
  if (httpError.type === 'entity.too.large') {
    return { status: 413, body: { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' } } };
  }
  if (httpError.code === 'ER_DUP_ENTRY') {
    return { status: 409, body: { error: { code: 'CONFLICT', message: 'Resource already exists' } } };
  }

  return {
    status: 500,
    body: { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong. Please try again later.' } },
  };
}

/** Global error-handling middleware: logs every failure and never leaks internals to clients. */
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  const { status, body } = normalizeError(err);

  if (status >= 500) {
    req.log.error({ err, userId: req.user?.sub }, 'Unhandled error while processing request');
  } else {
    req.log.warn({ code: body.error.code, status, userId: req.user?.sub }, body.error.message);
  }

  res.status(status).json(body);
};

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.path} not found`));
};
