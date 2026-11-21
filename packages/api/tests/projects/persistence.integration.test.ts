import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from '../../src/app.js';
import { createDraft, updateBrief } from '../../src/projects/drafts.js';
import {
  getProject,
  publishProject,
  saveProject,
} from '../../src/projects/projectService.js';
import type { ProjectRepository } from '../../src/projects/projectService.js';
import { startPrivatePostgres } from '../helpers/privatePostgres.js';
import { BRIEF } from '../fixtures/builds.js';

const require = createRequire(join(process.cwd(), 'package.json'));
const run = promisify(execFile);
let database: Awaited<ReturnType<typeof startPrivatePostgres>>;
let repository: ProjectRepository;
let client: (typeof import('../../src/db/client.js'))['prisma'];
let previousDatabaseUrl: string | undefined;

beforeAll(async () => {
  database = await startPrivatePostgres();
  previousDatabaseUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = database.url;
  await run(process.execPath, [
    require.resolve('prisma/build/index.js'),
    'migrate',
    'deploy',
    '--schema',
    'prisma/schema.prisma',
  ]);
  repository = (await import('../../src/db/projectRepository.js'))
    .projectRepository;
  client = (await import('../../src/db/client.js')).prisma;
}, 60000);

afterAll(async () => {
  if (client) await client.$disconnect();
  if (database) await database.stop();
  if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousDatabaseUrl;
});

describe('real PostgreSQL persistence', () => {
  it('applies the migration and round-trips unknown requirements as null', async () => {
    const migrations: unknown = await client.$queryRaw`
      SELECT COUNT(*)::int AS count FROM "_prisma_migrations" WHERE "finished_at" IS NOT NULL
    `;
    const rows = z
      .array(z.object({ count: z.number().int() }))
      .parse(migrations);
    expect(rows[0]?.count).toBeGreaterThan(0);
    const draft = createDraft({ ...BRIEF, budgetCents: null, payloadKg: null });
    const saved = await saveProject(repository, 'owner-a', draft, null);
    const restored = await getProject(repository, saved.id, 'owner-a');
    expect(restored.draft).toEqual(draft);
    expect(restored.draft.brief.budgetCents).toBeNull();
    await expect(
      getProject(repository, saved.id, 'owner-b'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(getProject(repository, saved.id, null)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('allows only one concurrent save against the same persisted revision', async () => {
    const draft = createDraft(BRIEF);
    const saved = await saveProject(
      repository,
      'concurrent-owner',
      draft,
      null,
    );
    const outcomes = await Promise.allSettled([
      saveProject(
        repository,
        'concurrent-owner',
        updateBrief(draft, { ...BRIEF, description: 'First editor' }),
        saved.revision,
      ),
      saveProject(
        repository,
        'concurrent-owner',
        updateBrief(draft, { ...BRIEF, description: 'Second editor' }),
        saved.revision,
      ),
    ]);
    expect(
      outcomes.filter((outcome) => outcome.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejected = outcomes.find((outcome) => outcome.status === 'rejected');
    expect(
      rejected?.status === 'rejected' ? rejected.reason : null,
    ).toMatchObject({ code: 'REVISION_CONFLICT' });
    expect(
      (await getProject(repository, saved.id, 'concurrent-owner')).revision,
    ).toBe(2);
  });

  it('keeps published snapshots unchanged by private edits and supports revocation', async () => {
    const draft = createDraft(BRIEF);
    const saved = await saveProject(repository, 'sharing-owner', draft, null);
    const published = await publishProject(
      repository,
      saved.id,
      'sharing-owner',
      saved.revision,
      true,
    );
    const changed = updateBrief(draft, {
      ...BRIEF,
      description: 'Private change after publication',
    });
    const updated = await saveProject(
      repository,
      'sharing-owner',
      changed,
      published.revision,
    );
    const publicView = await getProject(repository, saved.id, null);
    expect(publicView.draft.brief.description).toBe(BRIEF.description);
    expect(publicView).not.toHaveProperty('ownerId');
    await publishProject(
      repository,
      saved.id,
      'sharing-owner',
      updated.revision,
      false,
    );
    await expect(getProject(repository, saved.id, null)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('lists only owned projects and denies another owner’s overwrite', async () => {
    const draft = createDraft(BRIEF);
    const saved = await saveProject(repository, 'list-owner', draft, null);
    if (!repository.list)
      throw new Error('Database repository must support listing');
    const mine = await repository.list('list-owner');
    const other = await repository.list('different-owner');
    expect(mine.map((project) => project.id)).toContain(saved.id);
    expect(other).toEqual([]);
    await expect(
      saveProject(repository, 'different-owner', draft, saved.revision),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('enforces private saves, stale revision errors and public revocation through HTTP', async () => {
    const app = createApp({
      repository,
      authenticate: (request) => {
        const owner = request.headers['x-integration-owner'];
        return typeof owner === 'string' ? owner : null;
      },
    });
    const server = app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const address = server.address();
    if (address === null || typeof address === 'string')
      throw new Error('No test API address');
    const base = `http://127.0.0.1:${address.port}/api/v1`;
    async function request(
      path: string,
      method: string,
      body?: unknown,
      owner?: string,
    ) {
      return fetch(base + path, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(owner ? { 'x-integration-owner': owner } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    }
    try {
      const draft = createDraft(BRIEF);
      expect(
        (await request('/projects', 'POST', { draft, expectedRevision: null }))
          .status,
      ).toBe(401);
      const saved = await request(
        '/projects',
        'POST',
        { draft, expectedRevision: null },
        'http-owner',
      );
      expect(saved.status).toBe(200);
      expect(
        (
          await request(
            `/projects/${draft.id}`,
            'GET',
            undefined,
            'someone-else',
          )
        ).status,
      ).toBe(404);
      expect(
        (
          await request(
            '/projects',
            'POST',
            { draft, expectedRevision: 0 },
            'http-owner',
          )
        ).status,
      ).toBe(400);
      expect(
        (
          await request(
            `/projects/${draft.id}/share`,
            'PATCH',
            { expectedRevision: 1, isPublic: true },
            'http-owner',
          )
        ).status,
      ).toBe(200);
      const published = await request(`/projects/${draft.id}`, 'GET');
      expect(published.status).toBe(200);
      const publicBody: unknown = await published.json();
      expect(publicBody).toMatchObject({
        data: { draft: { brief: { description: BRIEF.description } } },
      });
      expect(JSON.stringify(publicBody)).not.toContain('http-owner');
      expect(
        (
          await request(
            '/projects',
            'POST',
            { draft, expectedRevision: 1 },
            'http-owner',
          )
        ).status,
      ).toBe(409);
      expect(
        (
          await request(
            `/projects/${draft.id}/share`,
            'PATCH',
            { expectedRevision: 2, isPublic: false },
            'http-owner',
          )
        ).status,
      ).toBe(200);
      expect((await request(`/projects/${draft.id}`, 'GET')).status).toBe(404);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
  });
});
