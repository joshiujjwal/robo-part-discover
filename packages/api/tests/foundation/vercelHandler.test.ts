import { createServer, type RequestListener, type Server } from 'node:http';
import { afterEach, expect, it, vi } from 'vitest';
import { z } from 'zod';

vi.mock('@clerk/express', () => ({
  getAuth: vi.fn(),
  clerkMiddleware: vi.fn(),
}));
vi.mock('../../src/db/projectRepository.js', () => ({
  projectRepository: {},
}));

let server: Server | undefined;

afterEach(async () => {
  vi.unstubAllEnvs();
  const activeServer = server;
  if (activeServer)
    await new Promise<void>((resolve, reject) =>
      activeServer.close((error) => (error ? reject(error) : resolve())),
    );
});

it('serves planning requests from the root adapter while preserving the injectable app factory', async () => {
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('DATABASE_URL', '');
  vi.stubEnv('CLERK_SECRET_KEY', '');
  vi.stubEnv('CLERK_PUBLISHABLE_KEY', '');
  const entry = await import('../../app.js');
  expect(entry).toHaveProperty('default', expect.any(Function));
  const handler = z
    .custom<RequestListener>((value) => typeof value === 'function')
    .parse(Reflect.get(entry, 'default'));
  const activeServer = createServer(handler).listen(0, '127.0.0.1');
  server = activeServer;
  await new Promise<void>((resolve) => activeServer.once('listening', resolve));
  const address = activeServer.address();
  if (!address || typeof address === 'string')
    throw new Error('No handler test address');
  const base = `http://127.0.0.1:${address.port}`;

  const health = await fetch(`${base}/health`);
  expect(health.status).toBe(200);
  expect(await health.json()).toEqual({ data: { status: 'ok' } });
  const draft = await fetch(`${base}/api/v1/drafts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'humanoid' }),
  });
  expect(draft.status).toBe(201);
  expect(await draft.json()).toMatchObject({
    data: { brief: { morphology: 'unknown' }, selections: [] },
  });
});
