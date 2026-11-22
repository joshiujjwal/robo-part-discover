import { t } from '../lib/i18n';

const STAGES = [
  { id: 'Mission', decision: 'Define the job' },
  { id: 'Architecture', decision: 'Compare physical forms' },
  { id: 'Subsystems', decision: 'Plan how it works' },
  { id: 'Parts', decision: 'Build an explainable list' },
] as const;

/** The current decision in the goal-first planning journey. */
export type PlanningStage = (typeof STAGES)[number]['id'];

const GUIDANCE = {
  Mission:
    'Keep unknowns visible. Confirm the job, capabilities and constraints before choosing hardware.',
  Architecture: 'Compare forms, not just silhouettes.',
  Subsystems:
    'Review motion, sensing, control and power before choosing individual products.',
  Parts:
    'Check quantities, dependencies and evidence gaps. A parts list is not a validated robot.',
} satisfies Record<PlanningStage, string>;

/** Navigation preserves the architecture prerequisite without implying completion. */
export interface PlanningJourneyProps {
  stage: PlanningStage;
  hasArchitecture: boolean;
  onSelect: (stage: PlanningStage) => void;
}

/** Orient builders around decisions and explain why downstream steps are locked. */
export function PlanningJourney({
  stage,
  hasArchitecture,
  onSelect,
}: PlanningJourneyProps) {
  return (
    <div className="mt-7">
      <nav
        aria-label={t('Planning stages')}
        className="grid grid-cols-2 gap-2 lg:grid-cols-4"
      >
        {STAGES.map((item, index) => {
          const isCurrent = stage === item.id;
          const isLocked =
            !hasArchitecture &&
            (item.id === 'Subsystems' || item.id === 'Parts');
          return (
            <button
              key={item.id}
              aria-label={t(item.id)}
              aria-describedby={`planning-${item.id}`}
              aria-current={isCurrent ? 'step' : undefined}
              disabled={isLocked}
              onClick={() => onSelect(item.id)}
              className={`flex items-center gap-3 rounded-lg border p-3 text-left disabled:opacity-50 ${isCurrent ? 'border-teal-300 bg-teal-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
            >
              <span
                aria-hidden="true"
                className={`grid h-8 w-8 shrink-0 place-content-center rounded-full text-sm font-semibold ${isCurrent ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                {index + 1}
              </span>
              <span>
                <span
                  className={`block text-sm font-semibold ${isCurrent ? 'text-teal-950' : 'text-slate-800'}`}
                >
                  {t(item.id)}
                </span>
                <span
                  id={`planning-${item.id}`}
                  className="mt-0.5 block text-xs text-slate-600"
                >
                  {t(item.decision)}
                </span>
              </span>
            </button>
          );
        })}
      </nav>
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
        <p className="max-w-2xl text-slate-700">{t(GUIDANCE[stage])}</p>
        {!hasArchitecture && (
          <p className="text-slate-600">
            {t('Choose an architecture to unlock subsystems and parts.')}
          </p>
        )}
      </div>
    </div>
  );
}
