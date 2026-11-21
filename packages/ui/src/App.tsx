import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { Draft } from '@robo-part-discover/api/types';
import {
  analyzeDraft,
  createDraft,
  exportDraft,
  loadProject,
  transitionDraft,
  type Project,
  type Transition,
} from './api/client';
import { readLocalDraft, writeLocalDraft } from './lib/localDraft';
import { t } from './lib/i18n';
import { StartPage } from './components/StartPage';
import { DiscoveryForm } from './components/DiscoveryForm';
import {
  ArchitectureCards,
  BuildReport,
  PartsPicker,
  SubsystemTree,
} from './components/BuildPlan';
import { CloudProjects } from './components/CloudProjects';
import { TemplatePicker } from './components/TemplatePicker';

const STAGES = ['Mission', 'Architecture', 'Subsystems', 'Parts'] as const;
type Stage = (typeof STAGES)[number];

/** The app is provider-independent unless a configured account provider is supplied. */
export interface AppProps {
  hasAccountProvider?: boolean;
}

/** Goal-first planning workspace with portable local drafts and honest evidence boundaries. */
export function App({ hasAccountProvider = false }: AppProps) {
  const [initial] = useState(readLocalDraft);
  const [draft, setDraft] = useState<Draft | null>(initial.draft);
  const [error, setError] = useState<string | null>(initial.error);
  const [feedback, setFeedback] = useState<string | null>(
    initial.draft ? 'Local draft restored.' : null,
  );
  const [stage, setStage] = useState<Stage>('Mission');
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [cloudProject, setCloudProject] = useState<Project | null>(null);
  const [publicId, setPublicId] = useState(() =>
    new URLSearchParams(window.location.search).get('project'),
  );
  const publicProject = useQuery({
    queryKey: ['public-project', publicId],
    enabled: publicId !== null,
    queryFn: () => loadProject(publicId ?? ''),
    retry: false,
  });
  const isReadOnly = publicId !== null;
  const activeDraft = isReadOnly ? (publicProject.data?.draft ?? null) : draft;
  const analysis = useQuery({
    queryKey: ['analysis', activeDraft],
    enabled: activeDraft !== null,
    queryFn: () => {
      if (!activeDraft) throw new Error('No draft to analyze.');
      return analyzeDraft(activeDraft);
    },
    retry: false,
  });
  function persist(next: Draft) {
    setDraft(next);
    try {
      writeLocalDraft(next);
      setFeedback(
        `Saved locally on this browser. Draft revision ${next.revision}.`,
      );
      setError(null);
    } catch {
      setFeedback(null);
      setError(
        'Local save failed. This draft is only in memory; browser storage may be unavailable or full.',
      );
    }
  }
  const mutation = useMutation({
    mutationFn: async (
      action:
        { description: string } | { transition: Transition; nextStage?: Stage },
    ): Promise<{ draft: Draft; nextStage?: Stage; isNew: boolean }> => {
      if ('description' in action)
        return {
          draft: await createDraft(action.description),
          nextStage: 'Mission' satisfies Stage,
          isNew: true,
        };
      if (!draft || isReadOnly) throw new Error('This snapshot is read-only.');
      return {
        draft: await transitionDraft(draft, action.transition),
        nextStage: action.nextStage,
        isNew: false,
      };
    },
    onSuccess: (result) => {
      persist(result.draft);
      if (result.nextStage) setStage(result.nextStage);
      if (result.isNew) setCloudProject(null);
    },
    onError: (cause) => setError(cause.message),
  });
  const download = useMutation({
    mutationFn: async (format: 'csv' | 'json') => {
      if (!activeDraft) throw new Error('Create a draft before exporting.');
      const blob = await exportDraft(activeDraft, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `robot-plan.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
    onError: (cause) => setError(cause.message),
  });
  const isPending = mutation.isPending || analysis.isFetching;
  function leavePublic() {
    setPublicId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('project');
    window.history.replaceState(null, '', url);
  }
  function copyPublic() {
    if (!activeDraft) return;
    persist({
      ...activeDraft,
      id: crypto.randomUUID(),
      revision: 0,
      history: [],
    });
    setCloudProject(null);
    setStage('Mission');
    leavePublic();
  }
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <a
            href="/"
            className="flex items-center gap-3 font-bold tracking-tight text-slate-950"
          >
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-content-center rounded-xl bg-teal-700 text-lg text-white"
            >
              R
            </span>
            {t('RoboPartDiscover')}
          </a>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            {t('Goal-first robot planning · preview')}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-12 sm:px-8">
        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {t(error)}
          </div>
        )}
        {isReadOnly && (
          <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <h1 className="text-xl font-bold text-amber-950">
              {t('Shared project · read-only snapshot')}
            </h1>
            <p className="mt-2 text-sm text-amber-900">
              {t(
                'Sharing does not certify a build. Start a new local copy to explore changes; the original project stays untouched.',
              )}
            </p>
            {publicProject.isPending && (
              <p className="mt-2" role="status">
                {t('Loading shared snapshot…')}
              </p>
            )}
            {publicProject.error && (
              <p className="mt-2 text-red-700" role="alert">
                {t(publicProject.error.message)}
              </p>
            )}
            <div className="mt-3 flex gap-3">
              <button
                disabled={!activeDraft}
                onClick={copyPublic}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {t('Start a new local copy')}
              </button>
              <button onClick={leavePublic} className="text-sm underline">
                {t('Return to local workspace')}
              </button>
            </div>
          </section>
        )}
        {!activeDraft && !isReadOnly && (
          <StartPage
            isPending={mutation.isPending}
            onStart={(description) => mutation.mutate({ description })}
          />
        )}
        {activeDraft && (
          <div className="pt-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">
                  {t(
                    isReadOnly ? 'Public snapshot' : 'Local planning workspace',
                  )}
                </p>
                <h1 className="mt-2 text-2xl font-bold text-slate-950">
                  {t(activeDraft.brief.description)}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {t('Draft revision:')} {activeDraft.revision}
                  {publicProject.data && isReadOnly
                    ? ` · ${t('Cloud version:')} ${publicProject.data.revision}`
                    : ''}
                </p>
              </div>
              {!isReadOnly && (
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsAdvanced(!isAdvanced)}
                    aria-pressed={isAdvanced}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {t(isAdvanced ? 'Guided mode' : 'Advanced mode')}
                  </button>
                  <button
                    disabled={isPending}
                    onClick={() => {
                      setDraft(null);
                      setCloudProject(null);
                      setStage('Mission');
                    }}
                    className="text-sm text-slate-500 underline"
                  >
                    {t('New goal')}
                  </button>
                </div>
              )}
            </div>
            {!isReadOnly && feedback && (
              <p role="status" className="mt-3 text-sm text-teal-800">
                {t(feedback)}
              </p>
            )}
            {!isReadOnly && (
              <nav
                aria-label={t('Planning stages')}
                className="mt-6 flex flex-wrap gap-2"
              >
                {STAGES.map((item, index) => (
                  <button
                    key={item}
                    aria-current={stage === item ? 'step' : undefined}
                    onClick={() => setStage(item)}
                    disabled={
                      (item === 'Parts' || item === 'Subsystems') &&
                      !activeDraft.architectureId
                    }
                    className={`rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-40 ${stage === item ? 'bg-teal-700 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}
                  >
                    <span aria-hidden="true">{index + 1} · </span>
                    {t(item)}
                  </button>
                ))}
              </nav>
            )}
            {analysis.isFetching && (
              <p role="status" className="mt-5 text-sm text-slate-500">
                {t('Revalidating the entire build…')}
              </p>
            )}
            {analysis.error && (
              <div
                role="alert"
                className="mt-5 rounded-xl bg-red-50 p-4 text-red-800"
              >
                {t('Build analysis unavailable:')} {t(analysis.error.message)}{' '}
                <button
                  onClick={() => {
                    void analysis.refetch();
                  }}
                  className="ml-2 underline"
                >
                  {t('Retry')}
                </button>
              </div>
            )}
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
              {isReadOnly ? (
                <>
                  <h2 className="text-xl font-semibold">
                    {t('Mission snapshot')}
                  </h2>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      ['Purpose', activeDraft.brief.purpose],
                      ['Morphology', activeDraft.brief.morphology],
                      ['Mobility', activeDraft.brief.mobility],
                      ['Architecture', activeDraft.architectureId ?? 'unknown'],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="font-semibold">{t(label)}</dt>
                        <dd className="text-slate-600">
                          {t(value === 'unknown' ? 'Unknown' : value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {analysis.data && (
                    <>
                      <div className="mt-8">
                        <SubsystemTree
                          analysis={analysis.data}
                          draft={activeDraft}
                        />
                      </div>
                      <BuildReport
                        analysis={analysis.data}
                        draft={activeDraft}
                        isPending={false}
                        isReadOnly
                        onConfirm={() => undefined}
                      />
                    </>
                  )}
                </>
              ) : (
                <>
                  {stage === 'Mission' && (
                    <DiscoveryForm
                      key={`${activeDraft.id}-${activeDraft.revision}`}
                      brief={activeDraft.brief}
                      questions={analysis.data?.questions ?? []}
                      isPending={isPending}
                      onSubmit={(brief) =>
                        mutation.mutate({
                          transition: { action: 'brief', brief },
                          nextStage: 'Architecture',
                        })
                      }
                    />
                  )}
                  {stage === 'Architecture' && analysis.data && (
                    <ArchitectureCards
                      analysis={analysis.data}
                      draft={activeDraft}
                      isPending={isPending}
                      onChoose={(architectureId) =>
                        mutation.mutate({
                          transition: {
                            action: 'architecture',
                            architectureId,
                          },
                          nextStage: 'Subsystems',
                        })
                      }
                    />
                  )}
                  {(stage === 'Subsystems' || stage === 'Parts') &&
                    analysis.data && (
                      <>
                        <SubsystemTree
                          analysis={analysis.data}
                          draft={activeDraft}
                        />
                        <TemplatePicker
                          options={analysis.data.templates ?? []}
                          draft={activeDraft}
                          isPending={isPending}
                          onApply={(templateId) =>
                            mutation.mutate({
                              transition: { action: 'template', templateId },
                              nextStage: 'Parts',
                            })
                          }
                        />
                        {stage === 'Subsystems' && (
                          <button
                            onClick={() => setStage('Parts')}
                            className="mt-6 rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white"
                          >
                            {t('Review plan & explore parts')}
                          </button>
                        )}
                        {stage === 'Parts' && (
                          <PartsPicker
                            analysis={analysis.data}
                            draft={activeDraft}
                            isPending={isPending}
                            onChange={(selections) =>
                              mutation.mutate({
                                transition: {
                                  action: 'selections',
                                  selections,
                                },
                              })
                            }
                          />
                        )}
                        <BuildReport
                          analysis={analysis.data}
                          draft={activeDraft}
                          isPending={isPending}
                          onConfirm={() =>
                            mutation.mutate({
                              transition: { action: 'confirm' },
                            })
                          }
                        />
                      </>
                    )}
                </>
              )}
              {isAdvanced && !isReadOnly && (
                <details className="mt-6 border-t border-slate-200 pt-5">
                  <summary className="cursor-pointer text-sm font-semibold">
                    {t('Advanced: inspect validated draft')}
                  </summary>
                  <p className="mt-2 text-xs text-slate-600">
                    {t(
                      'Advanced mode uses the same transitions and compatibility rules. No bypass of evidence review or unknown constraints.',
                    )}
                  </p>
                  <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-teal-100">
                    {JSON.stringify(activeDraft, null, 2)}
                  </pre>
                </details>
              )}
            </div>
            <section className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-sm text-slate-600">
                {t('Planning export (not an order):')}
              </span>
              {(['csv', 'json'] as const).map((format) => (
                <button
                  key={format}
                  disabled={download.isPending || isPending}
                  onClick={() => download.mutate(format)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
                >
                  {t(format === 'csv' ? 'Export CSV' : 'Export JSON')}
                </button>
              ))}
            </section>
          </div>
        )}
        {!isReadOnly &&
          (hasAccountProvider ? (
            <CloudProjects
              draft={draft}
              cloudProject={cloudProject}
              onLoad={(project) => {
                persist(project.draft);
                setCloudProject(project);
                setStage('Mission');
              }}
              onSaved={(project) => {
                setCloudProject(project);
              }}
            />
          ) : (
            <aside className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
              <h2 className="font-semibold text-slate-900">
                {t('Local-first, private by default')}
              </h2>
              <p className="mt-2">
                {t(
                  'Cloud saves require a configured account. This deployment has no account provider; drafts are saved only in this browser.',
                )}
              </p>
            </aside>
          ))}
      </main>
      <footer className="border-t border-slate-200 px-5 py-6 text-center text-xs text-slate-500">
        {t(
          'Exploration only. Firmware, wiring, simulation, and ordering are not generated in this preview.',
        )}
      </footer>
    </div>
  );
}
