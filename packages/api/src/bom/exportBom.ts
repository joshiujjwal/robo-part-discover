import { AppError } from '../lib/errors.js';
import type { BuildSelection, CatalogPart } from '../types/index.js';

/** A priced physical BOM row; unknown prices stay null. */
export interface BomRow {
  partId: string;
  name: string;
  quantity: number;
  unitPriceCents: number | null;
  lineTotalCents: number | null;
  observedAt: string | null;
  isStale: boolean;
}
/** Partial subtotal, not an all-in project cost. */
export interface Bom {
  rows: BomRow[];
  knownSubtotalCents: number;
  isPriceComplete: boolean;
  exclusions: string[];
}

/** Calculates quantities from dated observations, explicitly disclosing gaps. */
export function buildBom(
  selections: BuildSelection[],
  catalog: CatalogPart[],
  date: string,
): Bom {
  const now = Date.parse(date);
  if (!Number.isFinite(now))
    throw new AppError('INVALID_DATE', 'Invalid pricing reference date.', 400);
  const rows = selections.map((selection): BomRow => {
    const part = catalog.find((candidate) => candidate.id === selection.partId);
    if (!part)
      throw new AppError(
        'UNKNOWN_PART',
        `Unknown part: ${selection.partId}`,
        400,
      );
    const price = part.offer?.priceCents ?? null;
    const observedAt = part.offer?.observedAt ?? null;
    const age = observedAt === null ? null : now - Date.parse(observedAt);
    return {
      partId: part.id,
      name: part.name,
      quantity: selection.quantity,
      unitPriceCents: price,
      lineTotalCents: price === null ? null : price * selection.quantity,
      observedAt,
      isStale: age === null || age < 0 || age > 24 * 60 * 60 * 1000,
    };
  });
  return {
    rows,
    knownSubtotalCents: rows.reduce(
      (sum, row) => sum + (row.lineTotalCents ?? 0),
      0,
    ),
    isPriceComplete:
      rows.length > 0 &&
      rows.every((row) => row.lineTotalCents !== null && !row.isStale),
    exclusions: [
      'Tax and shipping',
      'Tools and charging equipment',
      'Unknown prices and unselected required accessories',
    ],
  };
}

function csvCell(value: string | number | null): string {
  let text = value === null ? 'unknown' : String(value);
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

/** Exports quantities, freshness and unresolved issues with spreadsheet-safe text. */
export function exportCsv(bom: Bom, unresolved: string[]): string {
  const lines = [
    [
      'Part ID',
      'Name',
      'Quantity',
      'Unit USD cents',
      'Line USD cents',
      'Observed',
      'Stale',
    ],
    ...bom.rows.map((row) => [
      row.partId,
      row.name,
      row.quantity,
      row.unitPriceCents,
      row.lineTotalCents,
      row.observedAt,
      row.isStale ? 'yes' : 'no',
    ]),
    ['Known partial subtotal USD cents', bom.knownSubtotalCents],
    [
      'Price coverage',
      bom.isPriceComplete
        ? 'all selected prices current'
        : 'incomplete or stale',
    ],
    ...bom.exclusions.map((exclusion) => ['Excluded', exclusion]),
    ...unresolved.map((message) => ['Unresolved', message]),
  ];
  return lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}
