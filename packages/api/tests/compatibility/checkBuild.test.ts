import { describe, expect, it } from 'vitest';
import {
  checkBuild,
  selectArchitecture,
  updateSelections,
} from '../../src/compatibility/checkBuild.js';
import { createDraft } from '../../src/projects/drafts.js';
import { BRIEF, CONTROLLER, MOTOR } from '../fixtures/builds.js';

describe('evidence-backed builds', () => {
  it('reports voltage conflicts instead of declaring a complete build', () => {
    const power = {
      ...CONTROLLER,
      id: 'power',
      subsystem: 'power' as const,
      specifications: { ...CONTROLLER.specifications, outputV: 12 },
    };
    const report = checkBuild(
      BRIEF,
      'wheeled',
      [
        { partId: 'power', quantity: 1 },
        { partId: MOTOR.id, quantity: 1 },
      ],
      [power, MOTOR],
    );
    expect(
      report.results.some(
        (result) =>
          result.status === 'fail' && result.rule === 'supply-voltage',
      ),
    ).toBe(true);
    expect(report.isComplete).toBe(false);
  });

  it('blocks completion when peak motor current is unknown', () => {
    const motor = {
      ...MOTOR,
      specifications: { ...MOTOR.specifications, demandPeakA: null },
    };
    const report = checkBuild(
      BRIEF,
      'wheeled',
      [
        { partId: CONTROLLER.id, quantity: 1 },
        { partId: MOTOR.id, quantity: 1 },
      ],
      [CONTROLLER, motor],
    );
    expect(
      report.results.some(
        (result) =>
          result.rule === 'peak-current' && result.status === 'unknown',
      ),
    ).toBe(true);
    expect(report.isComplete).toBe(false);
  });

  it('does not treat a kit and a separately selected included component as two requirements', () => {
    const kit = {
      ...CONTROLLER,
      id: 'kit',
      subsystem: 'structure' as const,
      included: [{ partId: MOTOR.id, quantity: 2 }],
    };
    const report = checkBuild(
      BRIEF,
      'wheeled',
      [
        { partId: 'kit', quantity: 1 },
        { partId: MOTOR.id, quantity: 1 },
      ],
      [kit, MOTOR],
    );
    expect(
      report.results.some(
        (result) =>
          result.rule === 'included-content' && result.status === 'fail',
      ),
    ).toBe(true);
  });

  it('preserves history and invalidates choices after architecture and actuator changes', () => {
    const draft = createDraft(BRIEF);
    const selected = selectArchitecture(draft, 'wheeled');
    const withParts = updateSelections(
      selected,
      [{ partId: MOTOR.id, quantity: 1 }],
      [MOTOR],
    );
    const changed = selectArchitecture(withParts, 'torso');
    expect(changed.brief).toEqual(BRIEF);
    expect(changed.selections).toEqual([]);
    expect(changed.history.length).toBeGreaterThan(withParts.history.length);
    expect(withParts.staleSubsystems).toContain('power');
    expect(withParts.staleSubsystems).toContain('control');
  });
});
