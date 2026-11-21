import { z } from 'zod';
import { CATALOG } from '../catalog/catalog.js';
import { applyTemplate, getTemplateOptions } from '../catalog/templates.js';
import {
  checkBuild,
  selectArchitecture,
  updateSelections,
} from '../compatibility/checkBuild.js';
import { buildBom, exportCsv } from '../bom/exportBom.js';
import { AppError } from '../lib/errors.js';
import { recordChange, updateBrief } from '../projects/drafts.js';
import {
  draftSchema,
  missionBriefSchema,
  selectionSchema,
} from '../types/index.js';
import type { Draft } from '../types/index.js';
import {
  compareArchitectures,
  getQuestions,
  getSubsystems,
} from './planner.js';

/** Validates atomic user actions and rejects unexpected fields. */
export const transitionSchema = z.discriminatedUnion('action', [
  z
    .object({
      draft: draftSchema,
      action: z.literal('brief'),
      brief: missionBriefSchema,
    })
    .strict(),
  z
    .object({
      draft: draftSchema,
      action: z.literal('architecture'),
      architectureId: draftSchema.shape.architectureId.unwrap(),
    })
    .strict(),
  z
    .object({
      draft: draftSchema,
      action: z.literal('selections'),
      selections: z.array(selectionSchema).max(100),
    })
    .strict(),
  z.object({ draft: draftSchema, action: z.literal('confirm') }).strict(),
  z
    .object({
      draft: draftSchema,
      action: z.literal('template'),
      templateId: z.string().min(1).max(100),
    })
    .strict(),
]);

/** Returns the full derived planning view without trusting imported report claims. */
export function analyzeDraft(input: Draft) {
  const draft = draftSchema.parse(input);
  const report = checkBuild(
    draft.brief,
    draft.architectureId,
    draft.selections,
    CATALOG.parts,
  );
  if (draft.catalogRevision !== CATALOG.revision) {
    report.results.push({
      rule: 'catalog-revision',
      status: 'unknown',
      severity: 'critical',
      message:
        'Catalog changed; revisit selections before claiming current compatibility.',
      evidence: [],
    });
    report.isComplete = false;
  }
  if (draft.staleSubsystems.length) {
    report.results.push({
      rule: 'stale-decisions',
      status: 'unknown',
      severity: 'critical',
      message: `Review changed subsystems: ${draft.staleSubsystems.join(', ')}.`,
      evidence: [],
    });
    report.isComplete = false;
  }
  if (draft.templateId) {
    const template = CATALOG.templates?.find(
      (item) => item.id === draft.templateId,
    );
    report.results.push({
      rule: 'starter-template',
      status: 'unknown',
      severity: 'critical',
      message: template
        ? `${template.name}: configuration review is ${template.reviewStatus}. ${template.missingInformation.join(' ')}`
        : 'The saved starter configuration is no longer in the current catalog.',
      evidence: template?.evidence.map((source) => source.url) ?? [],
    });
    report.isComplete = false;
  }
  return {
    draft,
    questions: getQuestions(draft.brief),
    architectures: compareArchitectures(draft.brief),
    subsystems: draft.architectureId
      ? getSubsystems(draft.architectureId, draft.brief.capabilities)
      : [],
    parts: CATALOG.parts,
    templates: getTemplateOptions(draft, CATALOG),
    report,
    bom: buildBom(
      draft.selections,
      CATALOG.parts,
      new Date().toISOString().slice(0, 10),
    ),
  };
}

/** Applies one explicit user decision and revalidates its schema. */
export function transitionDraft(
  input: z.infer<typeof transitionSchema>,
): Draft {
  let next: Draft;
  switch (input.action) {
    case 'brief':
      next = updateBrief(input.draft, input.brief);
      break;
    case 'architecture':
      next = selectArchitecture(input.draft, input.architectureId);
      break;
    case 'selections':
      if (!input.draft.architectureId)
        throw new AppError(
          'ARCHITECTURE_REQUIRED',
          'Choose an architecture before selecting parts.',
          400,
        );
      next = updateSelections(input.draft, input.selections, CATALOG.parts);
      break;
    case 'confirm':
      next = {
        ...recordChange(
          input.draft,
          'User reviewed affected subsystem decisions',
        ),
        staleSubsystems: [],
        catalogRevision: CATALOG.revision,
      };
      break;
    case 'template':
      next = applyTemplate(input.draft, input.templateId, CATALOG);
      break;
  }
  return draftSchema.parse(next);
}

/** Exports selections and unresolved checks together rather than hiding gaps. */
export function exportDraft(draft: Draft, format: 'csv' | 'json'): string {
  const view = analyzeDraft(draft);
  const unresolved = view.report.results
    .filter((result) => ['unknown', 'fail'].includes(result.status))
    .map((result) => result.message);
  return format === 'csv'
    ? exportCsv(view.bom, unresolved)
    : JSON.stringify({ draft, bom: view.bom, report: view.report }, null, 2);
}
