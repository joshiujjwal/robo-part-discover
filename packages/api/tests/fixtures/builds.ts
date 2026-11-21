import type { CatalogPart, MissionBrief } from '../../src/types/index.js';

export const BRIEF = {
  description: 'A small robot for learning to follow a line',
  purpose: 'learning',
  morphology: 'any',
  morphologyStrength: 'preferred',
  mobility: 'wheeled',
  capabilities: ['line-following'],
  budgetCents: 20000,
  environment: 'indoor-flat',
  control: 'programmed',
  skill: 'beginner',
  payloadKg: null,
  reachMm: null,
  runtimeMinutes: null,
  privacy: 'unknown',
  existingPartIds: [],
  confirmedAssumptions: [],
} satisfies MissionBrief;

export const CONTROLLER = {
  id: 'fixture-controller',
  name: 'Fixture controller',
  manufacturer: 'Test fixture',
  variant: 'A',
  subsystem: 'control',
  architectures: ['wheeled'],
  included: [],
  requires: [],
  specifications: {
    supplyMinV: 5,
    supplyMaxV: 6,
    outputV: null,
    continuousA: 2,
    peakA: 3,
    demandContinuousA: null,
    demandPeakA: null,
    connector: 'fixture-bus',
    signalV: 3.3,
  },
  evidence: [
    {
      url: 'https://example.com/controller',
      scope: 'Fixture electrical limits',
      observedAt: '2026-11-21',
    },
  ],
  reviewStatus: 'reviewed',
  offer: {
    url: 'https://example.com/controller',
    priceCents: 5000,
    currency: 'USD',
    observedAt: '2026-01-01',
    stock: 'unknown',
  },
} satisfies CatalogPart;

export const MOTOR = {
  ...CONTROLLER,
  id: 'fixture-motor',
  name: 'Fixture motor',
  subsystem: 'actuation',
  specifications: {
    ...CONTROLLER.specifications,
    continuousA: null,
    peakA: null,
    demandContinuousA: 1,
    demandPeakA: 2,
  },
  offer: null,
} satisfies CatalogPart;
