import { Prisma } from '@prisma/client';
import { AppError } from '../lib/errors.js';
import { draftSchema } from '../types/index.js';
import type { Draft } from '../types/index.js';
import type {
  ProjectRepository,
  StoredProject,
} from '../projects/projectService.js';
import { prisma } from './client.js';

interface DatabaseProject {
  id: string;
  ownerId: string;
  revision: number;
  draft: unknown;
  publicSnapshot: unknown;
}

function fromDatabase(project: DatabaseProject): StoredProject {
  return {
    id: project.id,
    ownerId: project.ownerId,
    revision: project.revision,
    draft: draftSchema.parse(project.draft),
    publicSnapshot:
      project.publicSnapshot === null
        ? null
        : draftSchema.parse(project.publicSnapshot),
  };
}

function jsonValue(value: unknown): Prisma.InputJsonValue | null {
  if (value === null) return null;
  if (
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  )
    return value;
  if (Array.isArray(value))
    return value.map((entry: unknown) => jsonValue(entry));
  if (typeof value === 'object') {
    const object: Record<string, Prisma.InputJsonValue | null> = {};
    for (const [key, entry] of Object.entries(value))
      object[key] = jsonValue(entry);
    return object;
  }
  throw new AppError(
    'INVALID_SNAPSHOT',
    'Snapshot contains a non-JSON value.',
    400,
  );
}

function snapshot(draft: Draft): Prisma.InputJsonValue {
  const value = jsonValue(draftSchema.parse(draft));
  if (value === null)
    throw new AppError('INVALID_SNAPSHOT', 'Missing project snapshot.', 400);
  return value;
}

/** Prisma-backed atomic revision updates using the singleton client. */
export const projectRepository: ProjectRepository = {
  async find(id) {
    const project = await prisma.project.findUnique({ where: { id } });
    return project ? fromDatabase(project) : null;
  },
  async create(project) {
    try {
      return fromDatabase(
        await prisma.project.create({
          data: {
            id: project.id,
            ownerId: project.ownerId,
            revision: project.revision,
            draft: snapshot(project.draft),
            publicSnapshot: Prisma.DbNull,
          },
        }),
      );
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new AppError(
          'REVISION_CONFLICT',
          'Another save created this project. Reload before updating.',
          409,
        );
      }
      throw error;
    }
  },
  async compareAndSwap(id, ownerId, revision, next) {
    const updated = await prisma.project.updateMany({
      where: { id, ownerId, revision },
      data: {
        revision: next.revision,
        draft: snapshot(next.draft),
        publicSnapshot:
          next.publicSnapshot === null
            ? Prisma.DbNull
            : snapshot(next.publicSnapshot),
      },
    });
    return updated.count === 1;
  },
  async list(ownerId) {
    const projects = await prisma.project.findMany({
      where: { ownerId },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
    return projects.map(fromDatabase);
  },
};
