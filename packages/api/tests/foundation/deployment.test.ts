import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// FAILING: the local-only entrypoint does not export an app for Vercel.
const runtime = vi.hoisted(() => {
  const app = { listen: vi.fn(() => ({ close: vi.fn() })) };
  return { app, createApp: vi.fn(() => app) };
});

vi.mock('../../src/app.js', () => ({ createApp: runtime.createApp }));
vi.mock('../../src/db/client.js', () => ({
  prisma: { $disconnect: vi.fn() },
}));
vi.mock('../../src/db/projectRepository.js', () => ({
  projectRepository: {},
}));
vi.mock('@clerk/express', () => ({ getAuth: vi.fn() }));
vi.mock('../../src/lib/logger.js', () => ({
  logInfo: vi.fn(),
  logError: vi.fn(),
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv('PORT', '3001');
  vi.stubEnv('DATABASE_URL', '');
  vi.stubEnv('CLERK_SECRET_KEY', '');
  vi.stubEnv('CLERK_PUBLISHABLE_KEY', '');
  vi.spyOn(process, 'once').mockReturnValue(process);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('deployment entrypoint', () => {
  it('exports the configured app on Vercel without binding a port or installing shutdown hooks', async () => {
    vi.stubEnv('VERCEL', '1');

    const entry = await import('../../src/index.js');

    expect(entry).toHaveProperty('default', runtime.app);
    expect(runtime.app.listen).not.toHaveBeenCalled();
    expect(process.once).not.toHaveBeenCalled();
  });

  it('preserves the loopback listener and shutdown hooks for local development', async () => {
    vi.stubEnv('VERCEL', '');

    await import('../../src/index.js');

    expect(runtime.app.listen).toHaveBeenCalledWith(
      3001,
      '127.0.0.1',
      expect.any(Function),
    );
    expect(process.once).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    expect(process.once).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
  });

  it('does not validate the unused local port when Vercel invokes the exported app', async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('PORT', 'not-a-local-port');

    await expect(import('../../src/index.js')).resolves.toHaveProperty(
      'default',
      runtime.app,
    );
  });
});
