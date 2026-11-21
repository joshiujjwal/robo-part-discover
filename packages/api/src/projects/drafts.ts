import { randomUUID } from 'node:crypto';
import { CATALOG } from '../catalog/catalog.js';
import { draftSchema, missionBriefSchema } from '../types/index.js';
import type { Draft, MissionBrief } from '../types/index.js';

/** Creates an explicit-unknown mission; description is not parsed into facts. */
export function emptyBrief(description: string): MissionBrief {
  return missionBriefSchema.parse({
    description,
    purpose: 'unknown',
    morphology: 'unknown',
    morphologyStrength: 'preferred',
    mobility: 'unknown',
    capabilities: [],
    budgetCents: null,
    environment: 'unknown',
    control: 'unknown',
    skill: 'unknown',
    payloadKg: null,
    reachMm: null,
    runtimeMinutes: null,
    privacy: 'unknown',
    existingPartIds: [],
    confirmedAssumptions: [],
  });
}

/** Creates a credential-free portable draft before choosing an architecture. */
export function createDraft(brief: MissionBrief): Draft {
  return draftSchema.parse({
    version: 1,
    id: randomUUID(),
    revision: 0,
    catalogRevision: CATALOG.revision,
    brief,
    architectureId: null,
    templateId: null,
    selections: [],
    staleSubsystems: [],
    decisions: {},
    history: [],
  });
}

/** Records the previous state before a decision changes. */
export function recordChange(draft: Draft, reason: string): Draft {
  return {
    ...draft,
    revision: draft.revision + 1,
    history: [
      ...draft.history,
      {
        revision: draft.revision,
        reason,
        brief: draft.brief,
        architectureId: draft.architectureId,
        templateId: draft.templateId,
        selections: draft.selections,
      },
    ].slice(-50),
  };
}

/** Changing requirements invalidates architecture and part choices, not history. */
export function updateBrief(draft: Draft, brief: MissionBrief): Draft {
  const validated = missionBriefSchema.parse(brief);
  if (JSON.stringify(validated) === JSON.stringify(draft.brief)) return draft;
  return {
    ...recordChange(
      draft,
      'Requirements changed; downstream choices need review',
    ),
    brief: validated,
    architectureId: null,
    templateId: null,
    selections: [],
    staleSubsystems: [
      'structure',
      'actuation',
      'sensing',
      'control',
      'power',
      'interface',
      'accessories',
    ],
    decisions: {},
  };
}
