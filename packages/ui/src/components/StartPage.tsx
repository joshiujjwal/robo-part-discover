import { useState } from 'react';
import { t } from '../lib/i18n';

/** Goal-first entry point; no components are selected by a free-text description. */
export interface StartPageProps {
  isPending: boolean;
  onStart: (description: string) => void;
}

/** Collect a mission before architecture or product decisions. */
export function StartPage({ isPending, onStart }: StartPageProps) {
  const [description, setDescription] = useState('');
  return (
    <section className="mx-auto max-w-4xl py-12 sm:py-20">
      <p className="mb-5 text-sm font-semibold uppercase tracking-widest text-teal-700">
        {t('From intention to an explainable build')}
      </p>
      <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-6xl">
        {t('Start with a goal. Not a shopping cart.')}
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
        {t(
          'Describe what your robot should do. Clarify the mission, compare architectures, then explore the systems and parts that make it possible.',
        )}
      </p>
      <form
        className="mt-9 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          onStart(description);
        }}
      >
        <label htmlFor="description" className="font-semibold text-slate-800">
          {t('What would you like to build?')}
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          required
          maxLength={2000}
          rows={3}
          placeholder={t('A robot that…')}
          className="mt-3 block w-full rounded-xl border border-slate-300 p-4 text-lg focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200"
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <span className="text-sm text-slate-500">
            {t('Guided discovery works without an AI account.')}
          </span>
          <button
            disabled={isPending || !description.trim()}
            className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {t(isPending ? 'Starting…' : 'Explore my goal')}
          </button>
        </div>
      </form>
      <div
        className="mt-6 flex flex-wrap gap-3"
        aria-label={t('Example goals')}
      >
        {[
          'humanoid that talks and waves',
          'a line-following robot for learning',
          'a research robot for indoor perception',
        ].map((example) => (
          <button
            key={example}
            disabled={isPending}
            onClick={() => {
              setDescription(example);
              onStart(example);
            }}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:border-teal-600 hover:text-teal-800"
          >
            {t(example)}
          </button>
        ))}
      </div>
      <div className="mt-14 grid gap-6 sm:grid-cols-3">
        {[
          [
            '01',
            'Mission before morphology',
            'A humanoid can be a stationary torso, a wheeled platform, or a walking research project.',
          ],
          [
            '02',
            'Unknown stays unknown',
            'Unconfirmed requirements, incomplete prices, and evidence gaps stay visible.',
          ],
          [
            '03',
            'Explore, not certify',
            'Compatibility checks support planning. They do not certify safety or physical build readiness.',
          ],
        ].map(([number, title, descriptionText]) => (
          <div key={number} className="border-t border-slate-200 pt-5">
            <span className="text-sm font-semibold text-teal-700">
              {t(number)}
            </span>
            <h2 className="mt-3 font-semibold text-slate-900">{t(title)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {t(descriptionText)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
