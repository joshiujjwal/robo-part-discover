import { describe, expect, it } from 'vitest';
import { buildBom, exportCsv } from '../../src/bom/exportBom.js';
import { CONTROLLER, MOTOR } from '../fixtures/builds.js';

describe('dated pricing and export', () => {
  it('labels missing prices and stale observations without a fake complete total', () => {
    const bom = buildBom(
      [
        { partId: CONTROLLER.id, quantity: 2 },
        { partId: MOTOR.id, quantity: 1 },
      ],
      [CONTROLLER, MOTOR],
      '2026-11-21',
    );
    expect(bom.knownSubtotalCents).toBe(10000);
    expect(bom.isPriceComplete).toBe(false);
    expect(bom.rows[0]?.isStale).toBe(true);
    expect(bom.exclusions).toContain('Tax and shipping');
    expect(exportCsv(bom, ['Peak current unknown'])).toContain(
      'Peak current unknown',
    );
  });

  it('escapes CSV fields and prevents spreadsheet formulas in exported text', () => {
    const part = { ...CONTROLLER, name: '=HYPERLINK("bad"),test' };
    const csv = exportCsv(
      buildBom([{ partId: part.id, quantity: 1 }], [part], '2026-11-21'),
      [],
    );
    expect(csv).toContain(`"'=HYPERLINK(""bad""),test"`);
  });
});
