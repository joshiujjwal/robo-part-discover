import { describe, expect, it } from 'vitest';
import { checkBuild } from '../../src/compatibility/checkBuild.js';
import { BRIEF, CONTROLLER } from '../fixtures/builds.js';

describe('budget constraints', () => {
  it('rejects a known selected-parts subtotal above the confirmed budget', () => {
    const controller = {
      ...CONTROLLER,
      offer: {
        ...CONTROLLER.offer,
        observedAt: new Date().toISOString().slice(0, 10),
      },
    };
    const report = checkBuild(
      { ...BRIEF, budgetCents: 6000 },
      'wheeled',
      [{ partId: controller.id, quantity: 2 }],
      [controller],
    );
    expect(report.results).toContainEqual(
      expect.objectContaining({ rule: 'budget', status: 'fail' }),
    );
  });

  it('does not turn missing prices into a passing budget check', () => {
    const controller = { ...CONTROLLER, offer: null };
    const report = checkBuild(
      BRIEF,
      'wheeled',
      [{ partId: controller.id, quantity: 1 }],
      [controller],
    );
    expect(report.results).toContainEqual(
      expect.objectContaining({ rule: 'budget', status: 'unknown' }),
    );
  });
});
