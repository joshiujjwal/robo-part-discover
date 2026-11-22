import { useId, useState } from 'react';
import type { ArchitectureId } from '@robo-part-discover/api/types';
import { t } from '../lib/i18n';
import { RobotFigure } from './RobotFigure';

interface ExampleProject {
  title: string;
  kind: 'Concept project' | 'External reference';
  description: string;
  goal: string;
  architecture: ArchitectureId | null;
  subsystems: readonly { title: string; decision: string }[];
  questions: readonly string[];
  simplerOption: string;
  limitations: string;
  action: string;
  sources: readonly { title: string; url: string }[];
}

const EXAMPLES = [
  {
    title: 'Water apartment plants',
    kind: 'Concept project',
    description:
      'A wheeled helper that brings water to indoor plants. Start by deciding whether mobility is actually necessary.',
    goal: 'Explore a wheeled robot to water plants in my apartment. Help me decide how it reaches the pots, how I control it, how much water it carries and how to prevent spills.',
    architecture: 'wheeled',
    subsystems: [
      {
        title: 'Mobility',
        decision:
          'Base, pot locations, floor clearance and supervised movement.',
      },
      {
        title: 'Water delivery',
        decision:
          'Reservoir, pump, nozzle or hose, and the height of each pot.',
      },
      {
        title: 'Control & sensing',
        decision:
          'Manual watering first; navigation and water sensing need separate evidence.',
      },
      {
        title: 'Power & protection',
        decision:
          'Water load, power requirements, spill containment and stop behavior.',
      },
    ],
    questions: [
      'How high are the pots, and can a nozzle reach them?',
      'How much water must the robot carry?',
      'Will you drive it, or does it need to find the plants?',
    ],
    simplerOption:
      'A fixed drip system or a stationary watering station may solve the job without a mobile robot.',
    limitations:
      'This is a new concept, not a supported watering kit. The current wheeled starter is not validated for carrying water, pumping or apartment navigation.',
    action: 'Use this as my mission',
    sources: [],
  },
  {
    title: 'Teach a tabletop arm',
    kind: 'External reference',
    description:
      'Explore a supervised pick-and-place learning setup inspired by LeRobot and the SO-101 arm.',
    goal: 'Explore a tabletop pick-and-place learning project inspired by LeRobot and SO-101. Help me decide the objects, reach, supervision, cameras and demonstration workflow before choosing hardware.',
    architecture: 'arm',
    subsystems: [
      {
        title: 'Arm & gripper',
        decision:
          'Exact arm revision, object fit, reach and a suitable table mount.',
      },
      {
        title: 'Teaching interface',
        decision:
          'Leader/follower teleoperation or another supported input device.',
      },
      {
        title: 'Observations',
        decision: 'The cameras and recorded observations required by the task.',
      },
      {
        title: 'Learning workflow',
        decision:
          'LeRobot recording, datasets, training and rollout are external tools.',
      },
    ],
    questions: [
      'Which objects should it pick up, and how far must it reach?',
      'Is teleoperation enough, or do you want learned behavior?',
      'What demonstrations, cameras and compute does the task need?',
    ],
    simplerOption:
      'Start with supervised teleoperation and one repeatable task before attempting learned behavior.',
    limitations:
      'LeRobot is not installed or run by this app. SO-101 is an upstream reference, not an approved catalog template here; confirm exact hardware and power requirements in its guide.',
    action: 'Use this as my mission',
    sources: [
      {
        title: 'LeRobot project',
        url: 'https://github.com/huggingface/lerobot',
      },
      {
        title: 'SO-101 hardware guide',
        url: 'https://huggingface.co/docs/lerobot/so101',
      },
    ],
  },
  {
    title: 'Capture UMI demonstrations',
    kind: 'External reference',
    description:
      'Teach manipulation through a hand-held gripper and camera. The capture rig and the robot that learns from it are different systems.',
    goal: 'Explore a robot-arm deployment informed by UMI hand-held demonstrations. Help me decide the task objects, gripper fit, workspace and capture/training workflow before choosing hardware.',
    architecture: null,
    subsystems: [
      {
        title: 'Capture tool',
        decision:
          'A hand-held parallel-jaw gripper, following the upstream hardware guide.',
      },
      {
        title: 'Observation & tracking',
        decision:
          'Gripper-mounted camera and the documented capture/pose-tracking workflow.',
      },
      {
        title: 'Data pipeline',
        decision:
          'Recording, processing and valid demonstrations for a specific task.',
      },
      {
        title: 'Robot deployment',
        decision:
          'A compatible robot arm, gripper and trained policy are still required.',
      },
    ],
    questions: [
      'What manipulation task and objects will you demonstrate?',
      'Do you need one gripper or coordinated two-handed capture?',
      'Which robot and gripper will execute the learned policy?',
    ],
    simplerOption:
      'Begin with one repeatable manipulation task before adding two-handed or long-horizon demonstrations.',
    limitations:
      'UMI is a demonstration and policy-learning framework, not an autonomous robot. Capture hardware stays in the external guide; this planner can explore the later robot-arm deployment, not generate a UMI rig or policy.',
    action: 'Plan the robot deployment',
    sources: [
      {
        title: 'UMI research & hardware guide',
        url: 'https://umi-gripper.github.io/',
      },
      {
        title: 'UMI codebase',
        url: 'https://github.com/real-stanford/universal_manipulation_interface',
      },
    ],
  },
] satisfies readonly ExampleProject[];

function CaptureFigure() {
  return (
    <svg
      viewBox="0 0 180 156"
      role="img"
      aria-label={t('Hand-held demonstration capture rig')}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-full w-full text-slate-600"
    >
      <title>{t('Hand-held demonstration capture rig')}</title>
      <desc>
        {t(
          'Concept of a gripper-mounted camera for human demonstrations, not an autonomous robot.',
        )}
      </desc>
      <path d="M66 65V38H55V17M114 65V38H125V17" />
      <rect
        x="57"
        y="65"
        width="66"
        height="46"
        rx="8"
        className="fill-white"
      />
      <rect
        x="72"
        y="75"
        width="36"
        height="25"
        rx="5"
        className="fill-teal-50"
      />
      <circle cx="90" cy="87" r="7" className="text-teal-700" />
      <rect
        x="81"
        y="111"
        width="18"
        height="30"
        rx="4"
        className="fill-slate-100"
      />
      <path d="M57 17H68M112 17H123" className="text-teal-700" />
    </svg>
  );
}

/** Example projects open an editable mission, never a prevalidated parts selection. */
export interface ExampleProjectsProps {
  isPending: boolean;
  onStart: (description: string) => void;
}

/** Explain real tasks and external robotics references before committing to hardware. */
export function ExampleProjects({ isPending, onStart }: ExampleProjectsProps) {
  const [example, setExample] = useState<ExampleProject>(EXAMPLES[0]);
  const id = useId();
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="mt-10 border-t border-slate-200 pt-8"
    >
      <h2
        id={`${id}-heading`}
        className="text-2xl font-bold tracking-tight text-slate-950"
      >
        {t('Explore example projects')}
      </h2>
      <p className="mt-2 max-w-2xl text-pretty text-sm leading-relaxed text-slate-600">
        {t(
          'See how a useful job becomes a system plan. These are starting briefs and external references, not ready-to-buy builds.',
        )}
      </p>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div
          role="group"
          aria-label={t('Choose an example project')}
          className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1"
        >
          {EXAMPLES.map((item) => (
            <button
              key={item.title}
              aria-label={t(item.title)}
              aria-pressed={example.title === item.title}
              aria-controls={`${id}-details`}
              disabled={isPending}
              onClick={() => setExample(item)}
              className={`min-h-11 rounded-lg border p-4 text-left disabled:opacity-50 ${example.title === item.title ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
            >
              <span className="block text-sm font-semibold text-slate-900">
                {t(item.title)}
              </span>
              <span className="mt-1 block text-xs text-slate-600">
                {t(item.kind)}
              </span>
            </button>
          ))}
        </div>
        <article
          id={`${id}-details`}
          aria-labelledby={`${id}-title`}
          className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3
                id={`${id}-title`}
                className="text-balance text-xl font-semibold text-slate-950"
              >
                {t(example.title)}
              </h3>
              <p className="mt-2 text-xs font-medium text-slate-600">
                {t(example.kind)} · {t('Not purchase-ready')}
              </p>
            </div>
            <div className="h-24 w-24 shrink-0">
              {example.architecture ? (
                <RobotFigure architecture={example.architecture} />
              ) : (
                <CaptureFigure />
              )}
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-slate-700">
            {t(example.description)}
          </p>
          <h4 className="mt-6 text-sm font-semibold text-slate-900">
            {t('Break it into systems')}
          </h4>
          <dl className="mt-3 grid gap-4 sm:grid-cols-2">
            {example.subsystems.map((subsystem) => (
              <div key={subsystem.title}>
                <dt className="text-sm font-semibold text-slate-800">
                  {t(subsystem.title)}
                </dt>
                <dd className="mt-1 text-pretty text-sm leading-relaxed text-slate-600">
                  {t(subsystem.decision)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 grid gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                {t('Decide before parts')}
              </h4>
              <ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-relaxed text-slate-600">
                {example.questions.map((question) => (
                  <li key={question}>{t(question)}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                {t('Try the simpler version first')}
              </h4>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-slate-600">
                {t(example.simplerOption)}
              </p>
            </div>
          </div>
          <p className="mt-5 text-pretty text-sm leading-relaxed text-slate-600">
            {t(example.limitations)}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {t(
              'No cost estimate or reviewed BOM is provided by this app for these examples.',
            )}
          </p>
          {example.sources.length > 0 && (
            <nav
              aria-label={t('Example project sources')}
              className="mt-4 flex flex-wrap gap-x-5 gap-y-2"
            >
              {example.sources.map((source) => (
                <a
                  key={source.url}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center text-sm text-teal-800 underline underline-offset-4"
                >
                  {t(source.title)}
                  <span className="sr-only">{t(' (opens new tab)')}</span>
                </a>
              ))}
            </nav>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              disabled={isPending}
              onClick={() => onStart(example.goal)}
              aria-busy={isPending}
              className="min-h-11 w-full rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 sm:w-auto"
            >
              {t(example.action)}
            </button>
            <p className="max-w-sm text-xs leading-relaxed text-slate-600">
              {t(
                'Opens an editable mission. Requirements remain unconfirmed and no parts are selected.',
              )}
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
