import { z } from 'zod';

const capabilitySchema = z.enum([
  'speech',
  'gestures',
  'grasping',
  'navigation',
  'walking',
  'line-following',
  'perception',
]);
const architectureIdSchema = z.enum([
  'torso',
  'wheeled-humanoid',
  'biped',
  'wheeled',
  'arm',
  'drone',
]);
const subsystemIdSchema = z.enum([
  'structure',
  'actuation',
  'sensing',
  'control',
  'power',
  'interface',
  'accessories',
]);
const nullablePositive = z.number().finite().nonnegative().nullable();
const sourceSchema = z
  .object({
    url: z
      .string()
      .url()
      .refine((url) => url.startsWith('https://'), 'Evidence must use HTTPS'),
    scope: z.string().min(1).max(1000),
    observedAt: z.string().date(),
  })
  .strict();

/** Validated task requirements; null/unknown means no confirmed value. */
export const missionBriefSchema = z
  .object({
    description: z.string().trim().min(1).max(2000),
    purpose: z.enum([
      'unknown',
      'learning',
      'interaction',
      'research',
      'manipulation',
      'inspection',
    ]),
    morphology: z.enum([
      'unknown',
      'any',
      'humanoid',
      'wheeled',
      'arm',
      'drone',
    ]),
    morphologyStrength: z.enum(['preferred', 'required']),
    mobility: z.enum(['unknown', 'stationary', 'wheeled', 'walking', 'flying']),
    capabilities: z
      .array(capabilitySchema)
      .max(7)
      .refine((items) => new Set(items).size === items.length),
    budgetCents: z.number().int().nonnegative().max(100000000).nullable(),
    environment: z.enum(['unknown', 'indoor-flat', 'outdoor', 'tabletop']),
    control: z.enum(['unknown', 'teleoperated', 'programmed', 'autonomous']),
    skill: z.enum(['unknown', 'beginner', 'advanced']),
    payloadKg: nullablePositive,
    reachMm: nullablePositive,
    runtimeMinutes: nullablePositive,
    privacy: z.enum(['unknown', 'local-only', 'cloud-allowed']),
    existingPartIds: z.array(z.string().min(1).max(100)).max(100),
    confirmedAssumptions: z.array(z.string().min(1).max(500)).max(30),
  })
  .strict();

/** Canonical mission object, shared with the browser. */
export interface MissionBrief extends z.infer<typeof missionBriefSchema> {}
/** Supported capability IDs, not an unbounded AI-generated taxonomy. */
export type Capability = z.infer<typeof capabilitySchema>;
/** Architecture IDs; availability is evaluated separately from identity. */
export type ArchitectureId = z.infer<typeof architectureIdSchema>;
/** Subsystem categories used for dependency tracking. */
export type SubsystemId = z.infer<typeof subsystemIdSchema>;

/** Source-backed component and optional dated supplier observation. */
export const catalogPartSchema = z
  .object({
    id: z.string().min(1).max(100),
    name: z.string().min(1).max(300),
    manufacturer: z.string().min(1).max(200),
    variant: z.string().min(1).max(200),
    subsystem: subsystemIdSchema,
    architectures: z.array(architectureIdSchema).min(1),
    included: z.array(
      z
        .object({
          partId: z.string().min(1),
          quantity: z.number().int().positive(),
        })
        .strict(),
    ),
    requires: z.array(
      z
        .object({
          partId: z.string().min(1),
          quantity: z.number().int().positive(),
        })
        .strict(),
    ),
    specifications: z
      .object({
        supplyMinV: nullablePositive,
        supplyMaxV: nullablePositive,
        outputV: nullablePositive,
        continuousA: nullablePositive,
        peakA: nullablePositive,
        demandContinuousA: nullablePositive,
        demandPeakA: nullablePositive,
        connector: z.string().min(1).nullable(),
        signalV: nullablePositive,
      })
      .strict(),
    evidence: z.array(sourceSchema),
    reviewStatus: z.enum(['pending', 'reviewed', 'build-tested']),
    offer: z
      .object({
        url: z
          .string()
          .url()
          .refine((url) => url.startsWith('https://')),
        priceCents: z.number().int().nonnegative().nullable(),
        currency: z.literal('USD'),
        observedAt: z.string().date(),
        stock: z.enum(['in-stock', 'limited', 'out-of-stock', 'unknown']),
      })
      .strict()
      .nullable(),
  })
  .strict()
  .superRefine((part, context) => {
    if (part.reviewStatus !== 'pending' && part.evidence.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Reviewed parts require evidence',
      });
    }
    const { supplyMinV, supplyMaxV } = part.specifications;
    if (supplyMinV !== null && supplyMaxV !== null && supplyMinV > supplyMaxV) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Invalid supply range',
      });
    }
  });

/** Catalog component; review is not a safety certificate. */
export interface CatalogPart extends z.infer<typeof catalogPartSchema> {}

/** Stable chosen component and physical quantity. */
export const selectionSchema = z
  .object({
    partId: z.string().min(1).max(100),
    quantity: z.number().int().positive().max(1000),
  })
  .strict();
/** A selection never refers to an unstable candidate-array index. */
export interface BuildSelection extends z.infer<typeof selectionSchema> {}

/** A source-linked configuration; documentation alone is not approval. */
export const buildTemplateSchema = z
  .object({
    id: z.string().min(1).max(100),
    name: z.string().min(1).max(200),
    description: z.string().min(1).max(2000),
    architectureId: architectureIdSchema,
    capabilities: z.array(capabilitySchema).min(1).max(7),
    requirements: z
      .object({
        purposes: z
          .array(missionBriefSchema.shape.purpose.exclude(['unknown']))
          .min(1),
        mobility: missionBriefSchema.shape.mobility.exclude(['unknown']),
        environments: z
          .array(missionBriefSchema.shape.environment.exclude(['unknown']))
          .min(1),
        controls: z
          .array(missionBriefSchema.shape.control.exclude(['unknown']))
          .min(1),
      })
      .strict(),
    parts: z
      .array(selectionSchema)
      .max(100)
      .refine(
        (parts) =>
          new Set(parts.map((part) => part.partId)).size === parts.length,
      ),
    evidence: z.array(sourceSchema).min(1),
    missingInformation: z.array(z.string().min(1).max(1000)).max(30),
    reviewStatus: z.enum(['pending', 'reviewed', 'build-tested']),
    reviewRecord: z
      .object({
        url: z
          .string()
          .url()
          .refine((url) => url.startsWith('https://')),
        reviewedAt: z.string().date(),
      })
      .strict()
      .nullable(),
  })
  .strict()
  .superRefine((template, context) => {
    if (template.reviewStatus !== 'pending' && template.reviewRecord === null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Approved templates require a separate review record',
      });
    }
    if (
      template.parts.length === 0 &&
      template.missingInformation.length === 0
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'An empty reference must disclose its missing BOM',
      });
    }
  });

/** Architecture-specific starter configuration and its evidence boundary. */
export interface BuildTemplate extends z.infer<typeof buildTemplateSchema> {}
/** Constraint-aware selection status, separate from engineering approval. */
export const templateOptionSchema = z
  .object({
    template: buildTemplateSchema,
    canApply: z.boolean(),
    reasons: z.array(z.string()),
  })
  .strict();
/** User-visible reasons to confirm or reject a starter configuration. */
export interface TemplateOption extends z.infer<typeof templateOptionSchema> {}

/** Validates stable IDs and references before catalog ingestion. */
export const catalogSchema = z
  .object({
    revision: z.string().min(1),
    parts: z.array(catalogPartSchema),
    templates: z.array(buildTemplateSchema).optional(),
  })
  .strict()
  .superRefine((catalog, context) => {
    const ids = new Set(catalog.parts.map((part) => part.id));
    if (ids.size !== catalog.parts.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Duplicate catalog IDs',
      });
    }
    for (const part of catalog.parts) {
      for (const required of part.requires) {
        if (!ids.has(required.partId)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Missing required part: ${required.partId}`,
          });
        }
      }
    }
    const templates = catalog.templates ?? [];
    if (
      new Set(templates.map((template) => template.id)).size !==
      templates.length
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Duplicate template IDs',
      });
    }
    for (const template of templates) {
      for (const selection of template.parts) {
        const part = catalog.parts.find(
          (candidate) => candidate.id === selection.partId,
        );
        if (!part) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Template references unknown part: ${selection.partId}`,
          });
          continue;
        }
        if (!part.architectures.includes(template.architectureId)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Template architecture does not match part: ${part.id}`,
          });
        }
        for (const requirement of part.requires) {
          const selected =
            template.parts.find((item) => item.partId === requirement.partId)
              ?.quantity ?? 0;
          const included = template.parts.reduce((sum, item) => {
            const contents =
              catalog.parts.find((candidate) => candidate.id === item.partId)
                ?.included ?? [];
            return (
              sum +
              contents
                .filter((content) => content.partId === requirement.partId)
                .reduce(
                  (subtotal, content) =>
                    subtotal + content.quantity * item.quantity,
                  0,
                )
            );
          }, 0);
          if (selected + included < requirement.quantity * selection.quantity) {
            context.addIssue({
              code: z.ZodIssueCode.custom,
              message: `Template requires additional ${requirement.partId}`,
            });
          }
        }
      }
    }
  });

/** Ingested catalog, including optional version-compatible starter references. */
export interface Catalog extends z.infer<typeof catalogSchema> {}

const historySchema = z
  .object({
    revision: z.number().int().nonnegative(),
    reason: z.string().min(1).max(500),
    brief: missionBriefSchema,
    architectureId: architectureIdSchema.nullable(),
    templateId: z.string().min(1).max(100).nullable().optional(),
    selections: z.array(selectionSchema),
  })
  .strict();

/** Portable untrusted-data boundary for local and cloud snapshots. */
export const draftSchema = z
  .object({
    version: z.literal(1),
    id: z.string().uuid(),
    revision: z.number().int().nonnegative(),
    catalogRevision: z.string().min(1),
    brief: missionBriefSchema,
    architectureId: architectureIdSchema.nullable(),
    templateId: z.string().min(1).max(100).nullable().optional(),
    selections: z
      .array(selectionSchema)
      .max(100)
      .refine(
        (selections) =>
          new Set(selections.map((item) => item.partId)).size ===
          selections.length,
      ),
    staleSubsystems: z.array(subsystemIdSchema),
    decisions: z.record(z.string().max(100), z.string().max(2000)),
    history: z.array(historySchema).max(50),
  })
  .strict();
/** Versioned planning state; no provider credentials belong here. */
export interface Draft extends z.infer<typeof draftSchema> {}

/** One explainable constraint check, with evidence and resolution. */
export interface RuleResult {
  rule: string;
  status: 'pass' | 'fail' | 'unknown' | 'not-applicable';
  severity: 'critical' | 'advisory';
  message: string;
  evidence: string[];
}
/** Coverage-aware compatibility summary; never a safety certificate. */
export interface CompatibilityReport {
  isComplete: boolean;
  results: RuleResult[];
  summary: string;
}
/** Task-fit alternative shown before a parts list. */
export interface ArchitectureOption {
  id: ArchitectureId;
  title: string;
  description: string;
  supports: Capability[];
  fitsRequirements: boolean;
  reasons: string[];
  tradeoffs: string[];
  support: 'exploration-only' | 'reviewed-template';
}
/** Next useful question in the deterministic discovery graph. */
export interface DiscoveryQuestion {
  field: keyof MissionBrief;
  title: string;
  why: string;
}
/** Functional breakdown and decisions preceding product selection. */
export interface SubsystemPlan {
  id: SubsystemId;
  title: string;
  requirement: string;
  options: string[];
  dependsOn: SubsystemId[];
}
