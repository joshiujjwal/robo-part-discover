import 'express-async-errors';
import { getAuth, clerkMiddleware } from '@clerk/express';
import express from 'express';
import type { ErrorRequestHandler, Express } from 'express';
import { ZodError } from 'zod';
import { AppError } from './lib/errors.js';
import { logError } from './lib/logger.js';
import { createPlanningRouter } from './routes/planning.js';
import { createProjectRouter } from './routes/projects.js';
import type { ProjectRouteDependencies } from './routes/projects.js';

/** Creates the API without starting a listener or implicitly connecting a database. */
export function createApp(dependencies?: ProjectRouteDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const allowedOrigin =
      process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173';
    if (req.headers.origin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization',
      );
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PATCH, OPTIONS',
      );
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });
  app.use(express.json({ limit: '100kb' }));
  const hasAuth = Boolean(
    process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY,
  );
  if (hasAuth) app.use(clerkMiddleware());
  app.get('/health', async (_req, res) => {
    res.json({ data: { status: 'ok' } });
  });
  app.use('/api/v1', createPlanningRouter());
  app.use(
    '/api/v1',
    createProjectRouter(
      dependencies ?? {
        authenticate: (req) => (hasAuth ? getAuth(req).userId : null),
      },
    ),
  );
  app.use((_req, _res, next) => {
    next(new AppError('NOT_FOUND', 'Route not found.', 404));
  });
  const handleError: ErrorRequestHandler = (
    error: unknown,
    _req,
    res,
    next,
  ) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error instanceof ZodError || error instanceof SyntaxError) {
      res.status(400).json({
        error: {
          code: 'INVALID_INPUT',
          message: 'The request does not match the planning contract.',
        },
      });
      return;
    }
    if (error instanceof AppError) {
      res
        .status(error.status)
        .json({ error: { code: error.code, message: error.message } });
      return;
    }
    logError(
      'INTERNAL_ERROR',
      error instanceof Error ? error.message : 'Unknown API error',
    );
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'The operation failed. Your local draft has not been changed.',
      },
    });
  };
  app.use(handleError);
  return app;
}
