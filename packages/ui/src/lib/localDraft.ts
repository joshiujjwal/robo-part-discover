import { draftSchema, type Draft } from '@robo-part-discover/api/types';

const STORAGE_KEY = 'robopartdiscover.draft.v1';

/** Explicit local recovery result; invalid data is never silently accepted. */
export interface LocalDraftResult {
  draft: Draft | null;
  error: string | null;
}

/** Load and validate a portable draft without replacing corrupt data. */
export function readLocalDraft(): LocalDraftResult {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { draft: null, error: null };
    const value: unknown = JSON.parse(raw);
    const result = draftSchema.safeParse(value);
    if (!result.success)
      return {
        draft: null,
        error: 'Saved local draft is invalid. Start a new draft to replace it.',
      };
    return { draft: result.data, error: null };
  } catch {
    return {
      draft: null,
      error:
        'Saved local draft is invalid or unavailable. Start a new draft to replace it.',
    };
  }
}

/** Persist only schema-valid data; storage failures remain visible to the user. */
export function writeLocalDraft(draft: Draft): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draftSchema.parse(draft)));
}
