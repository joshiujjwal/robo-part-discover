import { compareArchitectures } from '../discovery/planner.js';
import { buildBom } from '../bom/exportBom.js';
import { recordChange } from '../projects/drafts.js';
import { AppError } from '../lib/errors.js';
import type {
  ArchitectureId,
  BuildSelection,
  CatalogPart,
  CompatibilityReport,
  Draft,
  MissionBrief,
  RuleResult,
  SubsystemId,
} from '../types/index.js';

const REQUIRED_SUBSYSTEMS: SubsystemId[] = [
  'structure',
  'actuation',
  'control',
  'power',
];

function result(
  rule: string,
  status: RuleResult['status'],
  message: string,
  parts: CatalogPart[] = [],
  severity: RuleResult['severity'] = 'critical',
): RuleResult {
  return {
    rule,
    status,
    severity,
    message,
    evidence: parts.flatMap((part) =>
      part.evidence.map((source) => source.url),
    ),
  };
}

/** Evaluates documented checks; missing evidence never means compatible. */
export function checkBuild(
  brief: MissionBrief,
  architectureId: ArchitectureId | null,
  selections: BuildSelection[],
  catalog: CatalogPart[],
): CompatibilityReport {
  const results: RuleResult[] = [];
  const selected = selections.map((selection) => {
    const part = catalog.find((candidate) => candidate.id === selection.partId);
    if (!part)
      throw new AppError(
        'UNKNOWN_PART',
        `Unknown part: ${selection.partId}`,
        400,
      );
    return { part, quantity: selection.quantity };
  });
  const architecture = compareArchitectures(brief).find(
    (option) => option.id === architectureId,
  );
  const pricing = buildBom(
    selections,
    catalog,
    new Date().toISOString().slice(0, 10),
  );
  const budgetStatus =
    brief.budgetCents === null || !pricing.isPriceComplete
      ? 'unknown'
      : pricing.knownSubtotalCents > brief.budgetCents
        ? 'fail'
        : 'pass';
  results.push(
    result(
      'budget',
      budgetStatus,
      budgetStatus === 'unknown'
        ? 'Confirm budget and current selected-part prices; tax, shipping, tools and missing accessories remain excluded.'
        : budgetStatus === 'fail'
          ? 'The current selected-parts subtotal exceeds the confirmed parts budget.'
          : 'The current selected-parts subtotal fits the parts budget; excluded costs still need review.',
      selected.map((entry) => entry.part),
    ),
  );
  results.push(
    result(
      'architecture',
      !architecture
        ? 'unknown'
        : architecture.fitsRequirements
          ? 'pass'
          : 'fail',
      architecture
        ? architecture.reasons.join(' ')
        : 'Choose an architecture after clarifying the mission.',
    ),
  );
  results.push(
    result(
      'template-review',
      'unknown',
      'No complete reviewed template is available yet; this build remains exploration-only.',
    ),
  );
  for (const field of [
    'purpose',
    'mobility',
    'environment',
    'control',
    'skill',
  ] as const) {
    if (brief[field] === 'unknown')
      results.push(
        result(
          'requirements',
          'unknown',
          `Confirm ${field} before a complete build claim.`,
        ),
      );
  }
  if (!selections.length)
    results.push(result('selections', 'unknown', 'No parts selected.'));
  for (const { part, quantity } of selected) {
    results.push(
      result(
        'part-review',
        part.reviewStatus === 'pending' ? 'unknown' : 'pass',
        `${part.name}: ${part.reviewStatus === 'pending' ? 'evidence review pending' : 'documented part review available'}.`,
        [part],
      ),
    );
    if (architectureId && !part.architectures.includes(architectureId)) {
      results.push(
        result(
          'architecture-part',
          'fail',
          `${part.name} is not cataloged for the selected architecture.`,
          [part],
        ),
      );
    }
    for (const required of part.requires) {
      const purchased = selected
        .filter((entry) => entry.part.id === required.partId)
        .reduce((sum, entry) => sum + entry.quantity, 0);
      const included = selected.reduce(
        (sum, entry) =>
          sum +
          entry.part.included
            .filter((item) => item.partId === required.partId)
            .reduce(
              (subtotal, item) => subtotal + item.quantity * entry.quantity,
              0,
            ),
        0,
      );
      const requiredQuantity = required.quantity * quantity;
      results.push(
        result(
          'required-accessory',
          purchased + included >= requiredQuantity ? 'pass' : 'fail',
          `${part.name} requires ${requiredQuantity} of ${required.partId}; selected/included ${purchased + included}.`,
          [part],
        ),
      );
    }
    for (const included of part.included) {
      if (selected.some((entry) => entry.part.id === included.partId)) {
        results.push(
          result(
            'included-content',
            'fail',
            `${included.partId} is already included in ${part.name}; remove duplicate or document a separate use.`,
            [part],
          ),
        );
      }
    }
  }
  for (const subsystem of REQUIRED_SUBSYSTEMS) {
    if (!selected.some((entry) => entry.part.subsystem === subsystem)) {
      results.push(
        result(
          'subsystem-coverage',
          'unknown',
          `${subsystem} coverage or kit integration requires review.`,
        ),
      );
    }
  }
  const power = selected.filter((entry) => entry.part.subsystem === 'power');
  const loads = selected.filter((entry) =>
    ['actuation', 'control'].includes(entry.part.subsystem),
  );
  for (const supply of power) {
    for (const load of loads) {
      const voltage = supply.part.specifications.outputV;
      const { supplyMinV, supplyMaxV } = load.part.specifications;
      const status =
        voltage === null || supplyMinV === null || supplyMaxV === null
          ? 'unknown'
          : voltage < supplyMinV || voltage > supplyMaxV
            ? 'fail'
            : 'pass';
      results.push(
        result(
          'supply-voltage',
          status,
          `Check supply voltage from ${supply.part.name} to ${load.part.name}.`,
          [supply.part, load.part],
        ),
      );
    }
  }
  const actuators = selected.filter(
    (entry) => entry.part.subsystem === 'actuation',
  );
  const providers = selected.filter((entry) =>
    ['control', 'power'].includes(entry.part.subsystem),
  );
  for (const provider of providers) {
    for (const [rule, availableField, demandField] of [
      ['continuous-current', 'continuousA', 'demandContinuousA'],
      ['peak-current', 'peakA', 'demandPeakA'],
    ] as const) {
      if (!actuators.length) continue;
      const available = provider.part.specifications[availableField];
      const hasUnknownDemand = actuators.some(
        (entry) => entry.part.specifications[demandField] === null,
      );
      const demand = actuators.reduce(
        (sum, entry) =>
          sum + (entry.part.specifications[demandField] ?? 0) * entry.quantity,
        0,
      );
      const status =
        available === null || hasUnknownDemand
          ? 'unknown'
          : demand > available
            ? 'fail'
            : 'pass';
      results.push(
        result(
          rule,
          status,
          `${provider.part.name}: aggregate ${rule} capacity needs documented review.`,
          [provider.part, ...actuators.map((entry) => entry.part)],
        ),
      );
    }
  }
  if (actuators.length && !providers.length)
    results.push(
      result(
        'peak-current',
        'unknown',
        'No documented controller/power capacity for selected actuators.',
      ),
    );
  for (const controller of selected.filter(
    (entry) => entry.part.subsystem === 'control',
  )) {
    for (const actuator of actuators) {
      for (const field of ['connector', 'signalV'] as const) {
        const left = controller.part.specifications[field];
        const right = actuator.part.specifications[field];
        results.push(
          result(
            field === 'connector' ? 'connector-match' : 'signal-voltage',
            left === null || right === null
              ? 'unknown'
              : left === right
                ? 'pass'
                : 'fail',
            `${controller.part.name} and ${actuator.part.name}: matching ${field} alone does not verify pinout or protocol.`,
            [controller.part, actuator.part],
          ),
        );
      }
      results.push(
        result(
          'protocol-pinout',
          'unknown',
          'Exact pinout, protocol, channel capacity and driver support need separate review.',
          [controller.part, actuator.part],
        ),
      );
    }
  }
  if (brief.capabilities.includes('grasping')) {
    results.push(
      result(
        'payload-reach',
        'unknown',
        'Payload, reach and mechanical integration are not validated by this catalog.',
      ),
    );
  }
  results.push(
    result(
      'charging-and-tools',
      'unknown',
      'Charging equipment, computer compatibility, tools and installation must be reviewed.',
    ),
  );
  const isComplete = results.every(
    (entry) =>
      entry.severity !== 'critical' ||
      ['pass', 'not-applicable'].includes(entry.status),
  );
  return {
    isComplete,
    results,
    summary: isComplete
      ? 'No conflicts found in checked rules; not a safety certificate.'
      : 'Exploration-only: conflicts or critical unknowns remain.',
  };
}

/** Switching robot form invalidates downstream parts while retaining mission/history. */
export function selectArchitecture(
  draft: Draft,
  architectureId: ArchitectureId,
): Draft {
  if (draft.architectureId === architectureId) return draft;
  return {
    ...recordChange(draft, `Architecture changed to ${architectureId}`),
    architectureId,
    templateId: null,
    selections: [],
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
  };
}

/** Replaces selections and marks dependent subsystem decisions for explicit review. */
export function updateSelections(
  draft: Draft,
  selections: BuildSelection[],
  catalog: CatalogPart[],
): Draft {
  const ids = new Set<string>();
  for (const selection of selections) {
    if (ids.has(selection.partId))
      throw new AppError(
        'DUPLICATE_PART',
        'Part selections must be unique.',
        400,
      );
    ids.add(selection.partId);
    if (!catalog.some((part) => part.id === selection.partId))
      throw new AppError(
        'UNKNOWN_PART',
        `Unknown part: ${selection.partId}`,
        400,
      );
  }
  if (JSON.stringify(selections) === JSON.stringify(draft.selections))
    return draft;
  const changedIds = new Set(
    [...draft.selections, ...selections]
      .filter(
        (item) =>
          !draft.selections.some(
            (old) =>
              old.partId === item.partId && old.quantity === item.quantity,
          ) ||
          !selections.some(
            (next) =>
              next.partId === item.partId && next.quantity === item.quantity,
          ),
      )
      .map((item) => item.partId),
  );
  const stale = new Set<SubsystemId>(draft.staleSubsystems);
  for (const part of catalog.filter((candidate) =>
    changedIds.has(candidate.id),
  )) {
    stale.add(part.subsystem);
    for (const id of ['power', 'control', 'accessories'] as const)
      stale.add(id);
  }
  return {
    ...recordChange(draft, 'Parts changed; review affected subsystems'),
    selections,
    templateId: null,
    staleSubsystems: [...stale],
  };
}
