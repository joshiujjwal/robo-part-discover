import { getAuth } from '@clerk/express';
import 'express';
import { createApp } from './app.js';
import { projectRepository } from './db/projectRepository.js';
import { prisma } from './db/client.js';
import { logInfo, logError } from './lib/logger.js';

const hasAuth = Boolean(
  process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY,
);
const app = createApp({
  repository: process.env.DATABASE_URL ? projectRepository : undefined,
  authenticate: (req) => (hasAuth ? getAuth(req).userId : null),
});

/** Vercel invokes the configured handler without opening a listening socket. */
export default app;

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('PORT must be an integer between 1 and 65535');
  const server = app.listen(port, '127.0.0.1', () => {
    logInfo(`Robot planning API listening on ${port}`);
  });

  const shutdown = async (): Promise<void> => {
    server.close(async (error) => {
      await prisma.$disconnect();
      if (error) {
        logError('SHUTDOWN_ERROR', error.message);
        process.exitCode = 1;
      }
    });
  };
  process.once('SIGINT', () => {
    void shutdown();
  });
  process.once('SIGTERM', () => {
    void shutdown();
  });
}
