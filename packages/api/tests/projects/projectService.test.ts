import { describe, expect, it } from 'vitest';
import { createDraft } from '../../src/projects/drafts.js';
import {
  saveProject,
  getProject,
  publishProject,
} from '../../src/projects/projectService.js';
import type {
  ProjectRepository,
  StoredProject,
} from '../../src/projects/projectService.js';
import { BRIEF } from '../fixtures/builds.js';

function repository(): ProjectRepository {
  const records = new Map<string, StoredProject>();
  return {
    async find(id) {
      return records.get(id) ?? null;
    },
    async create(project) {
      records.set(project.id, project);
      return project;
    },
    async compareAndSwap(id, ownerId, revision, project) {
      const current = records.get(id);
      if (
        !current ||
        current.ownerId !== ownerId ||
        current.revision !== revision
      )
        return false;
      records.set(id, project);
      return true;
    },
  };
}

describe('private versioned project saves', () => {
  it('denies other owners and anonymous readers by default', async () => {
    const store = repository();
    const project = await saveProject(store, 'owner', createDraft(BRIEF), null);
    expect(project.publicSnapshot).toBeNull();
    await expect(getProject(store, project.id, 'other')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(getProject(store, project.id, null)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('rejects stale updates atomically and requires explicit publication', async () => {
    const store = repository();
    const draft = createDraft(BRIEF);
    const saved = await saveProject(store, 'owner', draft, null);
    await saveProject(
      store,
      'owner',
      { ...draft, revision: draft.revision + 1 },
      saved.revision,
    );
    await expect(
      saveProject(store, 'owner', draft, saved.revision),
    ).rejects.toMatchObject({ code: 'REVISION_CONFLICT' });
    const current = await getProject(store, saved.id, 'owner');
    await publishProject(store, saved.id, 'owner', current.revision, true);
    const publicProject = await getProject(store, saved.id, null);
    expect(publicProject.draft.brief.description).toEqual(BRIEF.description);
    expect(publicProject.ownerId).toBeUndefined();
  });
});
