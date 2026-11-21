import type {
  ArchitectureId,
  ArchitectureOption,
  Capability,
  DiscoveryQuestion,
  MissionBrief,
  SubsystemPlan,
} from '../types/index.js';

const QUESTIONS: DiscoveryQuestion[] = [
  {
    field: 'purpose',
    title: 'What job should it do?',
    why: 'The job determines which capabilities matter.',
  },
  {
    field: 'morphology',
    title: 'Must it look human, or only perform a particular job?',
    why: 'Appearance does not require walking.',
  },
  {
    field: 'mobility',
    title: 'Does it need to stay in place, roll, walk, or fly?',
    why: 'Mobility changes cost, mechanics and control.',
  },
  {
    field: 'capabilities',
    title: 'Which capabilities are required?',
    why: 'Speech, gestures and grasping require different subsystems.',
  },
  {
    field: 'budgetCents',
    title: 'What is your parts budget?',
    why: 'Tools, tax and shipping are separate unknown costs.',
  },
  {
    field: 'environment',
    title: 'Where will it operate?',
    why: 'A flat indoor surface and a tabletop need different designs.',
  },
  {
    field: 'control',
    title: 'Who controls its actions?',
    why: 'Teleoperation, programmed behavior and autonomy differ.',
  },
  {
    field: 'skill',
    title: 'What is your building experience?',
    why: 'Experience affects the suitable integration approach.',
  },
  {
    field: 'payloadKg',
    title: 'How much must it grasp or carry, in kg?',
    why: 'Payload drives mechanical requirements; leave unknown if unsure.',
  },
  {
    field: 'reachMm',
    title: 'How far must it reach, in mm?',
    why: 'Reach and payload cannot be chosen independently.',
  },
  {
    field: 'privacy',
    title: 'Must speech and perception stay local?',
    why: 'Voice interaction does not require a cloud service.',
  },
];

/** Returns applicable unanswered questions without guessing requirements. */
export function getQuestions(brief: MissionBrief): DiscoveryQuestion[] {
  return QUESTIONS.filter((question) => {
    if (
      ['payloadKg', 'reachMm'].includes(question.field) &&
      !brief.capabilities.includes('grasping')
    )
      return false;
    if (
      question.field === 'privacy' &&
      !brief.capabilities.some((capability) =>
        ['speech', 'perception'].includes(capability),
      )
    )
      return false;
    const value = brief[question.field];
    return (
      value === null ||
      value === 'unknown' ||
      (Array.isArray(value) && value.length === 0)
    );
  });
}

interface ArchitectureDefinition {
  id: ArchitectureId;
  title: string;
  description: string;
  supports: Capability[];
  mobility: MissionBrief['mobility'];
  humanoid: boolean;
  tradeoffs: string[];
}

const ARCHITECTURES: ArchitectureDefinition[] = [
  {
    id: 'torso',
    title: 'Stationary head and torso',
    description:
      'Explore interaction, gestures or tabletop manipulation without building a walking base.',
    supports: ['speech', 'gestures', 'grasping', 'perception'],
    mobility: 'stationary',
    humanoid: true,
    tradeoffs: [
      'No navigation',
      'Manipulation requires reviewed reach and payload limits',
      'No qualifying reviewed torso template yet',
    ],
  },
  {
    id: 'wheeled-humanoid',
    title: 'Wheeled humanoid',
    description: 'Combine a human-like upper body with a rolling base.',
    supports: ['speech', 'gestures', 'grasping', 'perception', 'navigation'],
    mobility: 'wheeled',
    humanoid: true,
    tradeoffs: [
      'Not human-like walking',
      'Base and torso integration still needs review',
    ],
  },
  {
    id: 'biped',
    title: 'Walking humanoid',
    description: 'Explore gait, balance and whole-body robotics research.',
    supports: [
      'speech',
      'gestures',
      'grasping',
      'perception',
      'navigation',
      'walking',
    ],
    mobility: 'walking',
    humanoid: true,
    tradeoffs: [
      'High mechanical and control complexity',
      'Exploration only; no purchase-ready walking build',
    ],
  },
  {
    id: 'wheeled',
    title: 'Small wheeled robot',
    description:
      'Learn sensing, programmed motion and line following with a compact base.',
    supports: ['line-following', 'navigation', 'perception'],
    mobility: 'wheeled',
    humanoid: false,
    tradeoffs: [
      'Does not look human',
      'Stock catalog example supports line following, not general autonomous navigation',
    ],
  },
  {
    id: 'arm',
    title: 'Stationary arm',
    description:
      'Explore task-focused manipulation without a complete humanoid.',
    supports: ['grasping', 'perception'],
    mobility: 'stationary',
    humanoid: false,
    tradeoffs: [
      'No mobility',
      'No reviewed arm template in the current catalog',
    ],
  },
  {
    id: 'drone',
    title: 'Flying robot',
    description:
      'Explore aerial sensing concepts rather than a shopping-ready aircraft.',
    supports: ['perception', 'navigation'],
    mobility: 'flying',
    humanoid: false,
    tradeoffs: [
      'Flight introduces specialized safety and regulatory requirements',
      'Exploration only',
    ],
  },
];

/** Compares conceptual task fit independently of catalog availability. */
export function compareArchitectures(
  brief: MissionBrief,
): ArchitectureOption[] {
  return ARCHITECTURES.map((architecture) => {
    const reasons: string[] = [];
    if (
      brief.mobility !== 'unknown' &&
      brief.mobility !== architecture.mobility
    ) {
      reasons.push(`Does not meet required ${brief.mobility} mobility.`);
    }
    if (brief.morphologyStrength === 'required') {
      if (brief.morphology === 'humanoid' && !architecture.humanoid)
        reasons.push('Does not meet required human-like appearance.');
      if (
        ['wheeled', 'arm', 'drone'].includes(brief.morphology) &&
        brief.morphology !== architecture.id
      )
        reasons.push('Does not match the required robot form.');
    }
    for (const capability of brief.capabilities) {
      if (!architecture.supports.includes(capability))
        reasons.push(`Does not support required ${capability}.`);
    }
    const fitsRequirements = reasons.length === 0;
    if (fitsRequirements) {
      reasons.push(
        'Conceptually fits the currently specified capabilities; this is not verified part compatibility.',
      );
      if (getQuestions(brief).length)
        reasons.push('Unanswered requirements still need clarification.');
    }
    return {
      id: architecture.id,
      title: architecture.title,
      description: architecture.description,
      supports: architecture.supports,
      fitsRequirements,
      reasons,
      tradeoffs: architecture.tradeoffs,
      support: 'exploration-only',
    };
  });
}

/** Exposes functional requirements and options before component shopping. */
export function getSubsystems(
  architectureId: ArchitectureId,
  capabilities: Capability[],
): SubsystemPlan[] {
  const isHumanoid = ['torso', 'wheeled-humanoid', 'biped'].includes(
    architectureId,
  );
  return [
    {
      id: 'structure',
      title: 'Structure and mounting',
      requirement: isHumanoid
        ? 'Support the head, torso and selected joints.'
        : 'Support the selected robot form and operating environment.',
      options: isHumanoid
        ? [
            'Reviewed torso kit when available',
            'Custom printed structure: exploration only',
          ]
        : ['Assembled platform', 'Kit with documented assembly'],
      dependsOn: [],
    },
    {
      id: 'actuation',
      title: 'Movement and joints',
      requirement: capabilities.includes('grasping')
        ? 'Meet documented payload and reach requirements.'
        : 'Provide the requested motion without assuming extra joints.',
      options: isHumanoid
        ? ['Gesturing joints', 'Manipulation joints with reviewed load limits']
        : ['Included drive motors', 'Custom drive: additional review needed'],
      dependsOn: ['structure', 'control', 'power'],
    },
    {
      id: 'sensing',
      title: 'Perception and sensing',
      requirement: capabilities.includes('line-following')
        ? 'Detect a line on a suitable surface.'
        : 'Observe only what the mission needs.',
      options: [
        'Included platform sensors',
        'Additional perception: check interfaces and software',
      ],
      dependsOn: ['control', 'power'],
    },
    {
      id: 'control',
      title: 'Compute and control',
      requirement:
        'Choose control strategy before a board or operating system.',
      options: [
        'Programmed MCU behavior',
        'Teleoperation',
        'Companion computer: integration required',
      ],
      dependsOn: ['power'],
    },
    {
      id: 'power',
      title: 'Power and protection',
      requirement:
        'Use documented supply ranges, peak loads and protection requirements.',
      options: [
        'Manufacturer-supported power configuration',
        'Unknown power configuration: do not claim compatibility',
      ],
      dependsOn: ['actuation'],
    },
    {
      id: 'interface',
      title: 'Communication and interaction',
      requirement: capabilities.includes('speech')
        ? 'Choose local or cloud-assisted speech deliberately.'
        : 'Choose how a person commands and observes the robot.',
      options: [
        'Onboard buttons and feedback',
        'External interface: documented integration required',
      ],
      dependsOn: ['control'],
    },
    {
      id: 'accessories',
      title: 'Cables, fasteners and tools',
      requirement:
        'Account for kit contents, missing cables, charging equipment and tools.',
      options: ['Included items', 'Required additional accessories'],
      dependsOn: ['structure', 'control', 'power'],
    },
  ];
}
