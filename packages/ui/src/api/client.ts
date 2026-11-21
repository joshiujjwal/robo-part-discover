import { z } from 'zod';
import {
  catalogPartSchema,
  draftSchema,
  missionBriefSchema,
  selectionSchema,
  templateOptionSchema,
  type ArchitectureId,
  type BuildSelection,
  type Draft,
  type MissionBrief,
} from '@robo-part-discover/api/types';

const architectureIdSchema = draftSchema.shape.architectureId.unwrap();
const subsystemIdSchema = draftSchema.shape.staleSubsystems.element;
const ruleSchema = z
  .object({
    rule: z.string(),
    status: z.enum(['pass', 'fail', 'unknown', 'not-applicable']),
    severity: z.enum(['critical', 'advisory']),
    message: z.string(),
    evidence: z.array(z.string()),
  })
  .strict();
const analysisSchema = z
  .object({
    draft: draftSchema,
    questions: z.array(
      z
        .object({
          field: missionBriefSchema.keyof(),
          title: z.string(),
          why: z.string(),
        })
        .strict(),
    ),
    architectures: z.array(
      z
        .object({
          id: architectureIdSchema,
          title: z.string(),
          description: z.string(),
          supports: missionBriefSchema.shape.capabilities.element.array(),
          fitsRequirements: z.boolean(),
          reasons: z.array(z.string()),
          tradeoffs: z.array(z.string()),
          support: z.enum(['exploration-only', 'reviewed-template']),
        })
        .strict(),
    ),
    subsystems: z.array(
      z
        .object({
          id: subsystemIdSchema,
          title: z.string(),
          requirement: z.string(),
          options: z.array(z.string()),
          dependsOn: z.array(subsystemIdSchema),
        })
        .strict(),
    ),
    parts: z.array(catalogPartSchema),
    templates: z.array(templateOptionSchema).optional(),
    report: z
      .object({
        isComplete: z.boolean(),
        results: z.array(ruleSchema),
        summary: z.string(),
      })
      .strict(),
    bom: z
      .object({
        rows: z.array(
          z
            .object({
              partId: z.string(),
              name: z.string(),
              quantity: z.number().int().positive(),
              unitPriceCents: z.number().int().nonnegative().nullable(),
              lineTotalCents: z.number().int().nonnegative().nullable(),
              observedAt: z.string().date().nullable(),
              isStale: z.boolean(),
            })
            .strict(),
        ),
        knownSubtotalCents: z.number().int().nonnegative(),
        isPriceComplete: z.boolean(),
        exclusions: z.array(z.string()),
      })
      .strict(),
  })
  .strict();
const projectSchema = z
  .object({
    id: z.string().uuid(),
    revision: z.number().int().nonnegative(),
    draft: draftSchema,
  })
  .strip();
const exportSchema = z
  .object({
    draft: draftSchema,
    bom: analysisSchema.shape.bom,
    report: analysisSchema.shape.report,
  })
  .strict();
const errorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
const configuredOrigin = import.meta.env.VITE_API_URL;
const API_ORIGIN = configuredOrigin
  ? new URL(z.string().url().parse(configuredOrigin)).origin
  : '';

/** Validated discovery response consumed by the guided interface. */
export interface Analysis extends z.infer<typeof analysisSchema> {}
/** A private versioned cloud project or explicitly shared snapshot. */
export interface Project extends z.infer<typeof projectSchema> {}
/** Server-validated state transitions, shared by guided and advanced modes. */
export interface Transition {
  action: 'brief' | 'architecture' | 'selections' | 'confirm' | 'template';
  brief?: MissionBrief;
  architectureId?: ArchitectureId;
  selections?: BuildSelection[];
  templateId?: string;
}

async function request(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const response = await fetch(`${API_ORIGIN}/api/v1/${path}`, init);
  if (!response.ok) {
    const value: unknown = await response.json().catch(() => null);
    const parsed = errorSchema.safeParse(value);
    throw new Error(
      parsed.success
        ? parsed.data.error.message
        : `Request failed (${response.status})`,
    );
  }
  return response;
}

async function jsonRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
  token?: string,
  method = 'POST',
): Promise<T> {
  const response = await request(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const value: unknown = await response.json();
  const result = z.object({ data: z.unknown() }).parse(value);
  return schema.parse(result.data);
}

/** Create a deterministic draft from a goal, without requiring an AI provider. */
export function createDraft(description: string): Promise<Draft> {
  return jsonRequest('drafts', draftSchema, { description });
}
/** Revalidate the entire build after every accepted state change. */
export function analyzeDraft(draft: Draft): Promise<Analysis> {
  return jsonRequest('analyze', analysisSchema, {
    draft: draftSchema.parse(draft),
  });
}
/** Apply one explicit decision through the canonical server transition rules. */
export function transitionDraft(
  draft: Draft,
  transition: Transition,
): Promise<Draft> {
  if (transition.brief) missionBriefSchema.parse(transition.brief);
  if (transition.selections)
    z.array(selectionSchema).parse(transition.selections);
  return jsonRequest('transition', draftSchema, {
    draft: draftSchema.parse(draft),
    ...transition,
  });
}
/** Save or explicitly migrate a local draft with optimistic version checking. */
export function saveProject(
  draft: Draft,
  expectedRevision: number | null,
  token: string,
): Promise<Project> {
  return jsonRequest(
    'projects',
    projectSchema,
    { draft: draftSchema.parse(draft), expectedRevision },
    token,
  );
}
/** List only the signed-in account's project snapshots. */
export function listProjects(token: string): Promise<Project[]> {
  return jsonRequest(
    'projects',
    z.array(projectSchema),
    undefined,
    token,
    'GET',
  );
}
/** Fetch a private authorized project or opt-in public snapshot. */
export function loadProject(id: string, token?: string): Promise<Project> {
  return jsonRequest(
    `projects/${encodeURIComponent(id)}`,
    projectSchema,
    undefined,
    token,
    'GET',
  );
}
/** Sharing is an explicit opt-in mutation, guarded by the current cloud version. */
export function shareProject(
  id: string,
  expectedRevision: number,
  isPublic: boolean,
  token: string,
): Promise<Project> {
  return jsonRequest(
    `projects/${encodeURIComponent(id)}/share`,
    projectSchema,
    { expectedRevision, isPublic },
    token,
    'PATCH',
  );
}
/** Download a server-validated planning export; this is not a purchase order. */
export async function exportDraft(
  draft: Draft,
  format: 'csv' | 'json',
): Promise<Blob> {
  const response = await request('export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft: draftSchema.parse(draft), format }),
  });
  if (format === 'json') {
    const value: unknown = await response.json();
    return new Blob([JSON.stringify(exportSchema.parse(value), null, 2)], {
      type: 'application/json',
    });
  }
  if (!response.headers.get('Content-Type')?.includes('text/csv'))
    throw new Error('Unexpected export response');
  return response.blob();
}
