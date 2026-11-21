import { AppError } from '../lib/errors.js';
import { draftSchema } from '../types/index.js';
import type { Draft } from '../types/index.js';

/** Storage record; owner information is never returned in public snapshots. */
export interface StoredProject {
  id: string;
  ownerId: string;
  revision: number;
  draft: Draft;
  publicSnapshot: Draft | null;
}
/** Sanitized immutable-at-publication public read. */
export interface PublicProject {
  id: string;
  revision: number;
  draft: Draft;
  ownerId?: never;
}
/** Atomic persistence boundary, implemented by the singleton Prisma adapter. */
export interface ProjectRepository {
  find(id: string): Promise<StoredProject | null>;
  create(project: StoredProject): Promise<StoredProject>;
  compareAndSwap(
    id: string,
    ownerId: string,
    revision: number,
    next: StoredProject,
  ): Promise<boolean>;
  list?(ownerId: string): Promise<StoredProject[]>;
}

/** Creates or updates an owned project with an atomic revision precondition. */
export async function saveProject(
  repository: ProjectRepository,
  ownerId: string,
  input: Draft,
  expectedRevision: number | null,
): Promise<StoredProject> {
  if (!ownerId)
    throw new AppError(
      'UNAUTHENTICATED',
      'An account is required for cloud saves.',
      401,
    );
  const draft = draftSchema.parse(input);
  const current = await repository.find(draft.id);
  if (!current) {
    if (expectedRevision !== null)
      throw new AppError(
        'REVISION_CONFLICT',
        'The saved project no longer exists.',
        409,
      );
    return repository.create({
      id: draft.id,
      ownerId,
      revision: 1,
      draft,
      publicSnapshot: null,
    });
  }
  if (current.ownerId !== ownerId)
    throw new AppError('NOT_FOUND', 'Project not found.', 404);
  if (expectedRevision !== current.revision)
    throw new AppError(
      'REVISION_CONFLICT',
      'Reload the project before saving changes.',
      409,
    );
  const next = { ...current, revision: current.revision + 1, draft };
  if (
    !(await repository.compareAndSwap(
      current.id,
      ownerId,
      current.revision,
      next,
    ))
  ) {
    throw new AppError(
      'REVISION_CONFLICT',
      'Another save changed this project.',
      409,
    );
  }
  return next;
}

/** Loads an owned draft or only the explicit public snapshot. */
export async function getProject(
  repository: ProjectRepository,
  id: string,
  ownerId: string | null,
): Promise<StoredProject | PublicProject> {
  const project = await repository.find(id);
  if (!project) throw new AppError('NOT_FOUND', 'Project not found.', 404);
  if (ownerId !== null && project.ownerId === ownerId) return project;
  if (project.publicSnapshot !== null)
    return { id, revision: project.revision, draft: project.publicSnapshot };
  throw new AppError('NOT_FOUND', 'Project not found.', 404);
}

/** Publishes an explicit snapshot or revokes access with owner/revision checks. */
export async function publishProject(
  repository: ProjectRepository,
  id: string,
  ownerId: string,
  expectedRevision: number,
  isPublic: boolean,
): Promise<StoredProject> {
  const project = await repository.find(id);
  if (!project || project.ownerId !== ownerId)
    throw new AppError('NOT_FOUND', 'Project not found.', 404);
  if (expectedRevision !== project.revision)
    throw new AppError(
      'REVISION_CONFLICT',
      'Reload before changing sharing.',
      409,
    );
  const next = {
    ...project,
    revision: project.revision + 1,
    publicSnapshot: isPublic ? project.draft : null,
  };
  if (!(await repository.compareAndSwap(id, ownerId, expectedRevision, next)))
    throw new AppError(
      'REVISION_CONFLICT',
      'Another update changed the project.',
      409,
    );
  return next;
}
