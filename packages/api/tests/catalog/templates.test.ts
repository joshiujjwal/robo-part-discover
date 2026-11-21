import { describe, expect, it } from 'vitest';
import { CATALOG } from '../../src/catalog/catalog.js';
import {
  applyTemplate,
  getTemplateOptions,
} from '../../src/catalog/templates.js';
import {
  selectArchitecture,
  updateSelections,
} from '../../src/compatibility/checkBuild.js';
import { analyzeDraft } from '../../src/discovery/plannerService.js';
import { createDraft } from '../../src/projects/drafts.js';
import { buildTemplateSchema, catalogSchema } from '../../src/types/index.js';
import { BRIEF } from '../fixtures/builds.js';

describe('source-linked starter configurations', () => {
  it('selects the known kit and exact accessory quantities without inventing requirements', () => {
    const draft = selectArchitecture(createDraft(BRIEF), 'wheeled');
    const next = applyTemplate(draft, '3pi-line-learning', CATALOG);
    expect(next.brief).toEqual(BRIEF);
    expect(next.templateId).toBe('3pi-line-learning');
    expect(next.selections).toEqual([
      { partId: 'pololu-4976', quantity: 1 },
      { partId: 'pololu-1002', quantity: 4 },
      { partId: 'pololu-2072', quantity: 1 },
    ]);
    expect(next.staleSubsystems).toContain('power');
    expect(analyzeDraft(next).report.isComplete).toBe(false);
  });

  it('requires confirmation of applicable constraints and rejects unsupported capabilities', () => {
    const draft = selectArchitecture(
      createDraft({ ...BRIEF, control: 'unknown' }),
      'wheeled',
    );
    const option = getTemplateOptions(draft, CATALOG).find(
      (item) => item.template.id === '3pi-line-learning',
    );
    expect(option?.canApply).toBe(false);
    expect(option?.reasons.join(' ')).toContain('control');
    expect(() => applyTemplate(draft, '3pi-line-learning', CATALOG)).toThrow(
      'control',
    );
    const autonomous = selectArchitecture(
      createDraft({ ...BRIEF, capabilities: ['navigation'] }),
      'wheeled',
    );
    expect(() =>
      applyTemplate(autonomous, '3pi-line-learning', CATALOG),
    ).toThrow('navigation');
  });

  it('keeps torso references useful but non-selectable when the BOM is incomplete', () => {
    const draft = selectArchitecture(
      createDraft({
        ...BRIEF,
        purpose: 'research',
        morphology: 'humanoid',
        mobility: 'stationary',
        environment: 'tabletop',
        capabilities: ['gestures'],
      }),
      'torso',
    );
    const option = getTemplateOptions(draft, CATALOG).find(
      (item) => item.template.id === 'poppy-torso-reference',
    );
    expect(option?.template.evidence[0]?.url).toContain('poppy-project');
    expect(option?.canApply).toBe(false);
    expect(option?.template.parts).toEqual([]);
  });

  it('rejects dangling references and under-specified accessories during ingestion', () => {
    const template = CATALOG.templates?.find(
      (item) => item.id === '3pi-line-learning',
    );
    if (!template) throw new Error('Missing starter fixture');
    expect(
      catalogSchema.safeParse({
        ...CATALOG,
        templates: [
          { ...template, parts: [{ partId: 'invented-part', quantity: 1 }] },
        ],
      }).success,
    ).toBe(false);
    expect(
      catalogSchema.safeParse({
        ...CATALOG,
        templates: [
          {
            ...template,
            parts: [
              { partId: 'pololu-4976', quantity: 1 },
              { partId: 'pololu-1002', quantity: 3 },
            ],
          },
        ],
      }).success,
    ).toBe(false);
    expect(
      buildTemplateSchema.safeParse({
        ...template,
        reviewStatus: 'reviewed',
        reviewRecord: null,
      }).success,
    ).toBe(false);
  });

  it('clears template identity when a selected configuration becomes a custom build', () => {
    const draft = applyTemplate(
      selectArchitecture(createDraft(BRIEF), 'wheeled'),
      '3pi-line-learning',
      CATALOG,
    );
    const custom = updateSelections(
      draft,
      [{ partId: 'pololu-4976', quantity: 2 }],
      CATALOG.parts,
    );
    expect(custom.templateId).toBeNull();
    expect(custom.history.at(-1)?.templateId).toBe('3pi-line-learning');
  });
});
