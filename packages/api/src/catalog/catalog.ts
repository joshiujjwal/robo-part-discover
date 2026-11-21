import { catalogSchema } from '../types/index.js';
import type { CatalogPart } from '../types/index.js';

const UNKNOWN_SPECIFICATIONS = {
  supplyMinV: null,
  supplyMaxV: null,
  outputV: null,
  continuousA: null,
  peakA: null,
  demandContinuousA: null,
  demandPeakA: null,
  connector: null,
  signalV: null,
};

function observation(
  id: string,
  name: string,
  manufacturer: string,
  subsystem: CatalogPart['subsystem'],
  scope: string,
): CatalogPart {
  const url = `https://www.pololu.com/product/${id}`;
  return {
    id: `pololu-${id}`,
    name,
    manufacturer,
    variant: `Pololu item ${id}`,
    subsystem,
    architectures: ['wheeled'],
    included: [],
    requires: [],
    specifications: { ...UNKNOWN_SPECIFICATIONS },
    evidence: [{ url, scope, observedAt: '2026-11-21' }],
    reviewStatus: 'pending',
    offer: {
      url,
      priceCents: null,
      currency: 'USD',
      observedAt: '2026-11-21',
      stock: 'unknown',
    },
  };
}

const turtle = observation(
  '4976',
  '3pi+ 32U4 OLED Turtle Edition, assembled',
  'Pololu',
  'structure',
  'Manufacturer describes assembled 75:1 LP motor platform, line sensors, encoders and IMU. Requires four AAA cells and a USB A to Micro-B programming cable. Integration review is pending.',
);
turtle.included = [
  { partId: '3pi-chassis', quantity: 1 },
  { partId: '3pi-control-board', quantity: 1 },
  { partId: '75-1-lp-motor', quantity: 2 },
  { partId: '3pi-wheel', quantity: 2 },
];
turtle.requires = [
  { partId: 'pololu-1002', quantity: 4 },
  { partId: 'pololu-2072', quantity: 1 },
];
const battery = observation(
  '1002',
  'NiMH AAA cell, 1.2 V, 900 mAh',
  'Generic',
  'power',
  'Sold as one cell. Manufacturer requires charging before use; compatible charging equipment must be selected separately.',
);
const cable = observation(
  '2072',
  'USB A to Micro-B cable, 6 ft, low/full-speed only',
  'Generic',
  'accessories',
  'Manufacturer-linked programming cable. Computer connector compatibility and charging equipment remain user-specific.',
);

/** Source-linked observations, deliberately not a reviewed complete-build catalog. */
export const CATALOG = catalogSchema.parse({
  revision: '2026-11-21-observations-1',
  parts: [turtle, battery, cable],
  templates: [
    {
      id: '3pi-line-learning',
      name: '3pi+ line-following starter',
      description:
        'A source-linked assembled platform and its documented batteries and programming cable. Charging equipment, software setup and evidence review remain separate.',
      architectureId: 'wheeled',
      capabilities: ['line-following'],
      requirements: {
        purposes: ['learning', 'research'],
        mobility: 'wheeled',
        environments: ['indoor-flat'],
        controls: ['programmed'],
      },
      parts: [
        { partId: 'pololu-4976', quantity: 1 },
        { partId: 'pololu-1002', quantity: 4 },
        { partId: 'pololu-2072', quantity: 1 },
      ],
      evidence: [
        {
          url: 'https://www.pololu.com/docs/0J83/1.1',
          scope:
            'Manufacturer kit contents and assembled-platform configurations; internal components are included, not separate purchases.',
          observedAt: '2026-11-21',
        },
        ...turtle.evidence,
      ],
      missingInformation: [
        'Compatible NiMH charging equipment and computer USB connector must be reviewed.',
        'Prices, stock and complete configuration approval are not verified.',
        'General navigation, camera perception and autonomous operation are not provided by this starter configuration.',
      ],
      reviewStatus: 'pending',
      reviewRecord: null,
    },
    {
      id: 'poppy-torso-reference',
      name: 'Poppy Torso reference',
      description:
        'Explore an open-source, table-mounted upper-body robot for education and research. This is an architecture reference, not a current kit quote or a complete purchasable BOM.',
      architectureId: 'torso',
      capabilities: ['gestures'],
      requirements: {
        purposes: ['learning', 'research', 'interaction'],
        mobility: 'stationary',
        environments: ['tabletop'],
        controls: ['programmed', 'teleoperated'],
      },
      parts: [],
      evidence: [
        {
          url: 'https://github.com/poppy-project/poppy-torso',
          scope:
            'Official project describes a 3D-printed upper body fixed to a table, with Python/Snap control and linked BOM/assembly documentation. Historical kit prices are not current USD offers.',
          observedAt: '2026-11-21',
        },
      ],
      missingInformation: [
        'A current variant-specific parts list, mounting, motors, controller and power configuration must be reviewed.',
        'Speech, perception and grasping integrations are not established by this reference.',
        'Current US availability, price and physical build verification are unknown.',
      ],
      reviewStatus: 'pending',
      reviewRecord: null,
    },
  ],
});
