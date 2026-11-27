import { useId, useState } from 'react';
import type { ArchitectureId } from '@robo-part-discover/api/types';
import { RobotFigure } from './RobotFigure';
import { ExampleProjects } from './ExampleProjects';
import { TaskScene, type RobotTask } from './TaskScene';
import { t } from '../lib/i18n';

const STARTING_POINTS = [
  {
    goal: 'a robot that waters plants in my apartment',
    title: 'Water plants',
    context: 'A helper for your apartment',
    task: 'plants',
  },
  {
    goal: 'humanoid that talks and waves',
    title: 'Talk & wave',
    context: 'Explore an expressive robot',
    task: 'interaction',
  },
  {
    goal: 'a line-following robot for learning',
    title: 'Learn robotics',
    context: 'Start with a line-following rover',
    task: 'learning',
  },
  {
    goal: 'a research robot for indoor perception',
    title: 'Explore sensing',
    context: 'Understand an indoor space',
    task: 'perception',
  },
] as const satisfies readonly {
  goal: string;
  title: string;
  context: string;
  task: RobotTask;
}[];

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
    <section className="mx-auto max-w-5xl py-7 sm:py-10">
      <h1 className="max-w-2xl text-balance text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl">
        {t('Start with a goal. Not a shopping cart.')}
      </h1>
      <p className="mt-3 max-w-2xl text-pretty text-base leading-relaxed text-slate-600">
        {t(
          'Pick a task or describe your own. We will work out the robot together.',
        )}
      </p>
      <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-10">
        <div role="group" aria-label={t('Choose a starting point')}>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            {t('Choose a task')}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4">
            {STARTING_POINTS.map((example, index) => (
              <li key={example.goal} className="min-w-0">
                <button
                  disabled={isPending}
                  aria-label={t(example.goal)}
                  aria-describedby={`${id}-example-${index}`}
                  onClick={() => {
                    setDescription(example.goal);
                    onStart(example.goal);
                  }}
                  className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-colors hover:border-teal-600 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 disabled:opacity-50"
                >
                  <span className="block aspect-[30/17] w-full bg-slate-100 p-2 group-hover:bg-teal-50">
                    <TaskScene task={example.task} />
                  </span>
                  <span className="flex w-full items-center justify-between gap-2 px-3 pt-3 sm:px-4">
                    <span className="text-sm font-semibold text-slate-900 sm:text-base">
                      {t(example.title)}
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-4 w-4 shrink-0 text-teal-700"
                    >
                      <path d="M5 12h14m-6-6 6 6-6 6" />
                    </svg>
                  </span>
                  <span
                    id={`${id}-example-${index}`}
                    aria-hidden="true"
                    className="block px-3 pb-4 pt-1 text-xs leading-relaxed text-slate-600 sm:px-4"
                  >
                    {t(example.context)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {t('Concepts to explore, not ready-to-buy kits.')}
          </p>
        </div>
        <form
          aria-busy={isPending}
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            onStart(description.trim());
          }}
        >
          <label htmlFor="description" className="font-semibold text-slate-800">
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
            rows={4}
            placeholder={t('For example: water the plants in my apartment')}
            className="mt-3 block w-full rounded-lg border border-slate-300 p-4 text-base placeholder:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-200 disabled:bg-slate-50"
          />
          <p
            id={`${id}-hint`}
            className="mt-3 text-pretty text-sm leading-relaxed text-slate-600"
          >
            {t('Describe the task. No parts knowledge needed.')}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <button
              disabled={isPending || !description.trim()}
              className="min-h-11 w-full rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {t(isPending ? 'Starting…' : 'Explore my goal')}
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            {t('No account needed. Your draft stays in this browser.')}
          </p>
        </form>
      </div>
      <details className="mt-6 border-t border-slate-200 pt-5">
        <summary className="min-h-11 cursor-pointer text-sm font-semibold text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
          {t('Why choose the job before the robot shape?')}
        </summary>
        <aside className="mt-3 rounded-xl bg-slate-100 p-5 sm:p-6">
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
      </details>
      <details className="mt-3 border-t border-slate-200 pt-5">
        <summary className="min-h-11 cursor-pointer text-sm font-semibold text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
          {t('Browse example projects')}
        </summary>
        <ExampleProjects isPending={isPending} onStart={onStart} />
      </details>
    </section>
  );
}
