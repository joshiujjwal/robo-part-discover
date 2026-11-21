import { describe, expect, it } from 'vitest';
import { draftSchema, missionBriefSchema } from '../../src/types/index.js';
import { createDraft, updateBrief } from '../../src/projects/drafts.js';
import { BRIEF } from '../fixtures/builds.js';

describe('draft contracts', () => {
  it('preserves unknown values and rejects malicious or malformed imported drafts', () => {
    const draft = createDraft({ ...BRIEF, budgetCents: null });
    expect(
      draftSchema.parse(JSON.parse(JSON.stringify(draft))).brief.budgetCents,
    ).toBeNull();
    expect(
      draftSchema.safeParse({ ...draft, providerToken: 'untrusted' }).success,
    ).toBe(false);
    expect(
      missionBriefSchema.safeParse({ ...BRIEF, budgetCents: -1 }).success,
    ).toBe(false);
    expect(
      missionBriefSchema.safeParse({ ...BRIEF, capabilities: ['invented'] })
        .success,
    ).toBe(false);
  });

  it('invalidates downstream choices without losing the previous mission', () => {
    const draft = {
      ...createDraft(BRIEF),
      architectureId: 'wheeled' as const,
      selections: [{ partId: 'fixture-controller', quantity: 1 }],
    };
    const changed = updateBrief(draft, { ...BRIEF, mobility: 'walking' });
    expect(changed.architectureId).toBeNull();
    expect(changed.selections).toEqual([]);
    expect(changed.history.at(-1)?.brief).toEqual(BRIEF);
    expect(changed.revision).toBe(draft.revision + 1);
  });
});
