import { describe, expect, it } from 'vitest';
import { catalogSchema } from '../../src/types/index.js';
import { CATALOG } from '../../src/catalog/catalog.js';
import { CONTROLLER } from '../fixtures/builds.js';

describe('catalog evidence', () => {
  it('rejects duplicate IDs and reviewed entries without sources', () => {
    expect(
      catalogSchema.safeParse({
        revision: 'test',
        parts: [CONTROLLER, CONTROLLER],
      }).success,
    ).toBe(false);
    expect(
      catalogSchema.safeParse({
        revision: 'test',
        parts: [{ ...CONTROLLER, evidence: [] }],
      }).success,
    ).toBe(false);
  });

  it('keeps unreviewed product observations exploration-only and never invents prices', () => {
    const catalog = catalogSchema.parse(CATALOG);
    expect(catalog.parts.some((part) => part.manufacturer === 'Pololu')).toBe(
      true,
    );
    expect(catalog.parts.every((part) => part.reviewStatus === 'pending')).toBe(
      true,
    );
    expect(
      catalog.parts.every(
        (part) => part.offer?.priceCents === null || part.offer === null,
      ),
    ).toBe(true);
  });
});
