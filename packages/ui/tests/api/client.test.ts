import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDraft, exportDraft, saveProject } from '../../src/api/client';
import { draft } from '../fixtures/draft';

afterEach(() => vi.unstubAllGlobals());

describe('validated frontend transport', () => {
  it('rejects malformed draft responses from the server', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ data: { version: 1 } })),
        ),
    );
    await expect(createDraft('robot')).rejects.toThrow();
  });

  it('validates cloud snapshots and drops unused private metadata', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: draft.id,
            revision: 1,
            draft,
            ownerId: 'private-user',
            publicSnapshot: null,
          },
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const result = await saveProject(draft, null, 'test-token');
    expect(result).toEqual({ id: draft.id, revision: 1, draft });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/projects',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token',
        }),
        body: JSON.stringify({ draft, expectedRevision: null }),
      }),
    );
  });

  it('rejects malformed compatibility data in JSON exports', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            draft,
            bom: { rows: 'invalid' },
            report: { isComplete: 'yes' },
          }),
        ),
      ),
    );
    await expect(exportDraft(draft, 'json')).rejects.toThrow();
  });

  it('surfaces server errors instead of pretending a cloud save succeeded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'REVISION_CONFLICT',
              message: 'Reload before saving changes.',
            },
          }),
          { status: 409 },
        ),
      ),
    );
    await expect(saveProject(draft, 1, 'test-token')).rejects.toThrow(
      'Reload before saving changes.',
    );
  });
});
