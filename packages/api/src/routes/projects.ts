import { Router } from 'express';
import type { Request } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import {
  getProject,
  publishProject,
  saveProject,
} from '../projects/projectService.js';
import type { ProjectRepository } from '../projects/projectService.js';
import { draftSchema } from '../types/index.js';

/** Dependencies keep authentication and persistence explicit and independently testable. */
export interface ProjectRouteDependencies {
  repository?: ProjectRepository;
  authenticate: (request: Request) => string | null;
}

function requireOwner(
  request: Request,
  dependencies: ProjectRouteDependencies,
): string {
  const ownerId = dependencies.authenticate(request);
  if (!ownerId)
    throw new AppError(
      'UNAUTHENTICATED',
      'Sign in to access private cloud projects.',
      401,
    );
  return ownerId;
}

function requireRepository(
  dependencies: ProjectRouteDependencies,
): ProjectRepository {
  if (!dependencies.repository)
    throw new AppError(
      'CLOUD_NOT_CONFIGURED',
      'Cloud storage is not configured; your local draft is still available.',
      503,
    );
  return dependencies.repository;
}

/** Authenticated cloud operations; anonymous access is limited to explicit public snapshots. */
export function createProjectRouter(
  dependencies: ProjectRouteDependencies,
): Router {
  const router = Router();
  router.get('/projects', async (req, res) => {
    const ownerId = requireOwner(req, dependencies);
    const repository = requireRepository(dependencies);
    if (!repository.list)
      throw new AppError(
        'CLOUD_NOT_CONFIGURED',
        'Project listing is not configured.',
        503,
      );
    res.json({ data: await repository.list(ownerId) });
  });
  router.post('/projects', async (req, res) => {
    const ownerId = requireOwner(req, dependencies);
    const input = z
      .object({
        draft: draftSchema,
        expectedRevision: z.number().int().positive().nullable(),
      })
      .strict()
      .parse(req.body);
    res.json({
      data: await saveProject(
        requireRepository(dependencies),
        ownerId,
        input.draft,
        input.expectedRevision,
      ),
    });
  });
  router.get('/projects/:id', async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    res.json({
      data: await getProject(
        requireRepository(dependencies),
        id,
        dependencies.authenticate(req),
      ),
    });
  });
  router.patch('/projects/:id/share', async (req, res) => {
    const ownerId = requireOwner(req, dependencies);
    const id = z.string().uuid().parse(req.params.id);
    const input = z
      .object({
        expectedRevision: z.number().int().positive(),
        isPublic: z.boolean(),
      })
      .strict()
      .parse(req.body);
    res.json({
      data: await publishProject(
        requireRepository(dependencies),
        id,
        ownerId,
        input.expectedRevision,
        input.isPublic,
      ),
    });
  });
  return router;
}
