import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { BRIEF } from '../fixtures/builds.js';
import { createDraft } from '../../src/projects/drafts.js';

const servers: Server[] = [];

async function serve(): Promise<string> {
  const server = createApp().listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('No test address');
  return `http://127.0.0.1:${address.port}`;
}

afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve())),
          ),
      ),
  );
});

describe('planning API', () => {
  it('creates a goal-first humanoid draft and returns questions instead of selected parts', async () => {
    const base = await serve();
    const created = await fetch(`${base}/api/v1/drafts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'humanoid' }),
    });
    const creation: unknown = await created.json();
    expect(created.status).toBe(201);
    expect(creation).toMatchObject({
      data: { brief: { morphology: 'unknown' }, selections: [] },
    });
    const response = await fetch(`${base}/api/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        draft: createDraft({
          ...BRIEF,
          purpose: 'unknown',
          morphology: 'unknown',
        }),
      }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: {
        questions: expect.arrayContaining([
          {
            field: 'purpose',
            title: expect.any(String),
            why: expect.any(String),
          },
        ]),
        report: { isComplete: false },
      },
    });
  });

  it('rejects malformed requests and unauthenticated cloud saves with error envelopes', async () => {
    const base = await serve();
    const invalid = await fetch(`${base}/api/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"draft":{}}',
    });
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({
      error: { code: 'INVALID_INPUT' },
    });
    const save = await fetch(`${base}/api/v1/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        draft: createDraft(BRIEF),
        expectedRevision: null,
      }),
    });
    expect(save.status).toBe(401);
  });
});
