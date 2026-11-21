import { useState } from 'react';
import { SignInButton, UserButton, useAuth } from '@clerk/clerk-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Draft } from '@robo-part-discover/api/types';
import {
  listProjects,
  loadProject,
  saveProject,
  shareProject,
  type Project,
} from '../api/client';
import { t } from '../lib/i18n';

/** Authenticated controls only rendered underneath a configured ClerkProvider. */
export interface CloudProjectsProps {
  draft: Draft | null;
  cloudProject: Project | null;
  onLoad: (project: Project) => void;
  onSaved: (project: Project) => void;
}

/** Explicit local-to-cloud migration and private-by-default, versioned saves. */
export function CloudProjects({
  draft,
  cloudProject,
  onLoad,
  onSaved,
}: CloudProjectsProps) {
  const { isSignedIn, getToken, userId } = useAuth();
  const client = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const projects = useQuery({
    queryKey: ['projects', userId],
    enabled: !!isSignedIn,
    queryFn: async () => listProjects(await token()),
  });
  async function token() {
    const value = await getToken();
    if (!value)
      throw new Error('Sign in to save projects to your private account.');
    return value;
  }
  const mutation = useMutation({
    mutationFn: async (action: {
      kind: 'save' | 'load' | 'share' | 'unshare';
      id?: string;
    }) => {
      const authToken = await token();
      if (action.kind === 'load' && action.id)
        return {
          project: await loadProject(action.id, authToken),
          kind: action.kind,
        };
      if (!draft) throw new Error('Create a local draft first.');
      if (action.kind === 'save') {
        const expectedRevision =
          cloudProject?.id === draft.id ? cloudProject.revision : null;
        return {
          project: await saveProject(draft, expectedRevision, authToken),
          kind: action.kind,
        };
      }
      if (!cloudProject || cloudProject.id !== draft.id)
        throw new Error('Save this local draft privately before sharing.');
      return {
        project: await shareProject(
          cloudProject.id,
          cloudProject.revision,
          action.kind === 'share',
          authToken,
        ),
        kind: action.kind,
      };
    },
    onSuccess: ({ project, kind }) => {
      if (kind === 'load') onLoad(project);
      else onSaved(project);
      setFeedback(
        kind === 'share'
          ? `Public sharing enabled. Link: ${window.location.origin}/?project=${encodeURIComponent(project.id)}`
          : kind === 'unshare'
            ? 'Public sharing disabled.'
            : kind === 'load'
              ? 'Private project loaded into your local workspace.'
              : `Saved to private cloud. Version ${project.revision}.`,
      );
      void client.invalidateQueries({ queryKey: ['projects', userId] });
    },
  });
  if (!isSignedIn)
    return (
      <section className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-semibold text-slate-900">
          {t('Private cloud projects')}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {t(
            'Your draft stays local until you explicitly save it to a signed-in account.',
          )}
        </p>
        <SignInButton mode="modal">
          <button className="mt-3 rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {t('Sign in for private cloud saves')}
          </button>
        </SignInButton>
      </section>
    );
  return (
    <section className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">
          {t('Private cloud projects')}
        </h2>
        <UserButton />
      </div>
      <p className="mt-2 text-sm text-slate-600">
        {t(
          'Saving migrates this local draft explicitly. Public sharing is separate and opt-in.',
        )}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          disabled={!draft || mutation.isPending}
          onClick={() => mutation.mutate({ kind: 'save' })}
          className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          {t(
            cloudProject?.id === draft?.id
              ? 'Save private cloud version'
              : 'Save local draft to private cloud',
          )}
        </button>
        {cloudProject?.id === draft?.id && cloudProject && (
          <>
            <span className="self-center text-xs text-slate-500">
              {t('Cloud version:')} {cloudProject.revision}
            </span>
            <button
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ kind: 'share' })}
              className="rounded-lg border border-amber-500 px-3 py-2 text-sm text-amber-900"
            >
              {t('Enable public snapshot sharing')}
            </button>
            <button
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ kind: 'unshare' })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {t('Disable public sharing')}
            </button>
          </>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {t(
          'Sharing uses the last saved cloud snapshot, not unsaved local changes. Anyone with the link can read it.',
        )}
      </p>
      {feedback && (
        <p role="status" className="mt-3 break-all text-sm text-teal-800">
          {t(feedback)}
        </p>
      )}
      {mutation.error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {t(mutation.error.message)}
        </p>
      )}
      <h3 className="mt-5 text-sm font-semibold">{t('Your saved projects')}</h3>
      {projects.isPending && (
        <p className="mt-2 text-sm text-slate-500">
          {t('Loading private projects…')}
        </p>
      )}
      {projects.error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t(projects.error.message)}
        </p>
      )}
      {projects.data?.length === 0 && (
        <p className="mt-2 text-sm text-slate-500">
          {t('No cloud projects yet.')}
        </p>
      )}
      <ul className="mt-2 space-y-2">
        {projects.data?.map((project) => (
          <li key={project.id}>
            <button
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ kind: 'load', id: project.id })}
              className="text-left text-sm text-teal-800 underline"
            >
              {t(project.draft.brief.description)} · {t('Version')}{' '}
              {project.revision}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
