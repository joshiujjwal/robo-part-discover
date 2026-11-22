import { useId, useState } from 'react';
import type { ArchitectureId } from '@robo-part-discover/api/types';
import { RobotFigure } from './RobotFigure';
import { ExampleProjects } from './ExampleProjects';
import { t } from '../lib/i18n';

const STARTING_POINTS = [
  {
    goal: 'humanoid that talks and waves',
    context: 'Interaction, gestures and human-shaped alternatives',
  },
  {
    goal: 'a line-following robot for learning',
    context: 'A small, focused starting point for learning robotics',
  },
  {
    goal: 'a research robot for indoor perception',
    context: 'Explore sensing, control and privacy requirements',
  },
] as const;

const FORMS = [
  {
    architecture: 'torso',
    title: 'Tabletop torso',
    purpose: 'Interaction without navigation',
  },
  {
    architecture: 'wheeled-humanoid',
    title: 'Wheeled humanoid',
    purpose: 'A human-shaped platform that moves',
  },
  {
    architecture: 'biped',
    title: 'Walking humanoid',
    purpose: 'Gait and balance research; exploration only',
  },
] as const satisfies readonly {
  architecture: ArchitectureId;
  title: string;
  purpose: string;
}[];

/** Goal-first entry point; no components are selected by a free-text description. */
export interface StartPageProps {
  isPending: boolean;
  onStart: (description: string) => void;
}

/** Collect a mission before architecture or product decisions. */
export function StartPage({ isPending, onStart }: StartPageProps) {
  const [description, setDescription] = useState('');
  const id = useId();
  return (
    <section className="py-8 sm:py-12">
      <h1 className="max-w-2xl text-balance text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl">
        {t('Start with a goal. Not a shopping cart.')}
      </h1>
      <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-slate-600 sm:text-lg">
        {t(
          'Tell us the job. Clarify what it needs, compare physical approaches, then choose the systems and parts that belong together.',
        )}
      </p>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <div>
          <form
            aria-busy={isPending}
            className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            onSubmit={(event) => {
              event.preventDefault();
              onStart(description.trim());
            }}
          >
            <label
              htmlFor="description"
              className="font-semibold text-slate-800"
            >
              {t('What would you like to build?')}
            </label>
            <textarea
              id="description"
              value={description}
              disabled={isPending}
              aria-describedby={`${id}-hint`}
              onChange={(event) => setDescription(event.target.value)}
              required
              maxLength={2000}
              rows={3}
              placeholder={t('A robot that…')}
              className="mt-3 block w-full rounded-lg border border-slate-300 p-4 text-base placeholder:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-200 disabled:bg-slate-50"
            />
            <p
              id={`${id}-hint`}
              className="mt-3 text-sm leading-relaxed text-slate-600"
            >
              {t(
                'Start with the task and where it happens. You do not need to know the robot type or any parts yet.',
              )}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-slate-600">
                {t('No account needed. Your draft stays in this browser.')}
              </span>
              <button
                disabled={isPending || !description.trim()}
                className="min-h-11 w-full rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 sm:w-auto"
              >
                {t(isPending ? 'Starting…' : 'Explore my goal')}
              </button>
            </div>
          </form>
          <div
            role="group"
            className="mt-7"
            aria-label={t('Choose a starting point')}
          >
            <h2 className="text-sm font-semibold text-slate-900">
              {t('Choose a starting point')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {t('These start a mission, not a preselected shopping list.')}
            </p>
            <ul className="mt-3 divide-y divide-slate-200">
              {STARTING_POINTS.map((example, index) => (
                <li key={example.goal}>
                  <button
                    disabled={isPending}
                    aria-describedby={`${id}-example-${index}`}
                    onClick={() => {
                      setDescription(example.goal);
                      onStart(example.goal);
                    }}
                    className="group flex min-h-11 w-full items-center justify-between gap-4 rounded-lg px-2 py-4 text-left hover:bg-teal-50 disabled:opacity-50"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-slate-900 group-hover:text-teal-800">
                        {t(example.goal)}
                      </span>
                      <span
                        id={`${id}-example-${index}`}
                        aria-hidden="true"
                        className="mt-1 block text-xs leading-relaxed text-slate-600"
                      >
                        {t(example.context)}
                      </span>
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-5 w-5 shrink-0 text-teal-700"
                    >
                      <path d="M5 12h14m-6-6 6 6-6 6" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <aside className="rounded-xl border border-slate-200 bg-slate-100 p-5 sm:p-6">
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">
            {t('One goal. Different robots.')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {t(
              '“Humanoid” describes a shape, not a job. Decide what it must do before deciding whether it needs legs.',
            )}
          </p>
          <ul className="mt-4 divide-y divide-slate-200">
            {FORMS.map((form) => (
              <li
                key={form.architecture}
                className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 py-3"
              >
                <div className="h-24">
                  <RobotFigure architecture={form.architecture} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t(form.title)}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {t(form.purpose)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600">
            {t(
              'Concepts, not complete builds. Unknown requirements and unreviewed hardware stay visible throughout planning.',
            )}
          </p>
        </aside>
      </div>
      <ExampleProjects isPending={isPending} onStart={onStart} />
      <ol
        aria-label={t('How planning works')}
        className="mt-8 grid grid-cols-2 gap-5 border-t border-slate-200 pt-6 sm:grid-cols-4"
      >
        {[
          ['Mission', 'What does success look like?'],
          ['Architecture', 'Which physical form fits?'],
          ['Subsystems', 'How will it work?'],
          ['Parts', 'What belongs in the build?'],
        ].map(([title, question], index) => (
          <li key={title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="text-sm font-medium text-slate-500"
            >
              {index + 1}
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">{t(title)}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {t(question)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
