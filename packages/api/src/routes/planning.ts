import { Router } from 'express';
import { z } from 'zod';
import {
  analyzeDraft,
  exportDraft,
  transitionDraft,
  transitionSchema,
} from '../discovery/plannerService.js';
import { createDraft, emptyBrief } from '../projects/drafts.js';
import { draftSchema } from '../types/index.js';

const draftRequest = z.object({ draft: draftSchema }).strict();

/** Thin routes for deterministic discovery and explicit state transitions. */
export function createPlanningRouter(): Router {
  const router = Router();
  router.post('/drafts', async (req, res) => {
    const input = z
      .object({ description: z.string().trim().min(1).max(2000) })
      .strict()
      .parse(req.body);
    res.status(201).json({ data: createDraft(emptyBrief(input.description)) });
  });
  router.post('/analyze', async (req, res) => {
    const input = draftRequest.parse(req.body);
    res.json({ data: analyzeDraft(input.draft) });
  });
  router.post('/transition', async (req, res) => {
    const input = transitionSchema.parse(req.body);
    res.json({ data: transitionDraft(input) });
  });
  router.post('/export', async (req, res) => {
    const input = z
      .object({ draft: draftSchema, format: z.enum(['csv', 'json']) })
      .strict()
      .parse(req.body);
    res.type(input.format === 'csv' ? 'text/csv' : 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="robot-build.${input.format}"`,
    );
    res.send(exportDraft(input.draft, input.format));
  });
  return router;
}
