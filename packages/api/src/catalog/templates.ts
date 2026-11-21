import { compareArchitectures } from '../discovery/planner.js';
import { recordChange } from '../projects/drafts.js';
import { AppError } from '../lib/errors.js';
import { draftSchema } from '../types/index.js';
import type {
  BuildTemplate,
  Catalog,
  Draft,
  TemplateOption,
} from '../types/index.js';

function evaluateTemplate(
  draft: Draft,
  template: BuildTemplate,
): TemplateOption {
  const reasons: string[] = [];
  const { brief } = draft;
  if (draft.architectureId !== template.architectureId)
    reasons.push('Choose this template’s architecture first.');
  const architecture = compareArchitectures(brief).find(
    (option) => option.id === template.architectureId,
  );
  if (!architecture?.fitsRequirements)
    reasons.push(
      'The architecture does not meet the stated hard requirements.',
    );
  for (const capability of brief.capabilities) {
    if (!template.capabilities.includes(capability))
      reasons.push(`This template does not establish required ${capability}.`);
  }
  if (brief.purpose === 'unknown')
    reasons.push('Confirm purpose before applying this template.');
  else if (!template.requirements.purposes.includes(brief.purpose))
    reasons.push('This template does not establish the requested purpose.');
  if (brief.mobility === 'unknown')
    reasons.push('Confirm mobility before applying this template.');
  else if (brief.mobility !== template.requirements.mobility)
    reasons.push('This template does not provide the required mobility.');
  if (brief.environment === 'unknown')
    reasons.push('Confirm environment before applying this template.');
  else if (!template.requirements.environments.includes(brief.environment))
    reasons.push(
      'This template does not establish operation in the selected environment.',
    );
  if (brief.control === 'unknown')
    reasons.push('Confirm control before applying this template.');
  else if (!template.requirements.controls.includes(brief.control))
    reasons.push(
      'This template does not provide the selected control strategy.',
    );
  if (brief.capabilities.length === 0)
    reasons.push(
      'Confirm required capabilities before applying this template.',
    );
  if (template.parts.length === 0)
    reasons.push('This reference has no reviewed, selectable parts list yet.');
  return { template, canApply: reasons.length === 0, reasons };
}

/** Exposes configuration fit without confusing it with review or purchase readiness. */
export function getTemplateOptions(
  draft: Draft,
  catalog: Catalog,
): TemplateOption[] {
  return (catalog.templates ?? [])
    .filter((template) => template.architectureId === draft.architectureId)
    .map((template) => evaluateTemplate(draft, template));
}

/** Applies known quantities only after the user confirms applicable requirements. */
export function applyTemplate(
  draft: Draft,
  templateId: string,
  catalog: Catalog,
): Draft {
  const template = catalog.templates?.find(
    (candidate) => candidate.id === templateId,
  );
  if (!template)
    throw new AppError(
      'UNKNOWN_TEMPLATE',
      'Starter configuration not found.',
      400,
    );
  const option = evaluateTemplate(draft, template);
  if (!option.canApply)
    throw new AppError('TEMPLATE_REQUIREMENTS', option.reasons.join(' '), 400);
  return draftSchema.parse({
    ...recordChange(draft, `Selected starter configuration: ${template.name}`),
    templateId,
    catalogRevision: catalog.revision,
    selections: template.parts,
    decisions: {},
    staleSubsystems: [
      'structure',
      'actuation',
      'sensing',
      'control',
      'power',
      'interface',
      'accessories',
    ],
  });
}
