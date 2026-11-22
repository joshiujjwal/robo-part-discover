import { useState } from 'react';
import type {
  ArchitectureId,
  BuildSelection,
  Draft,
} from '@robo-part-discover/api/types';
import type { Analysis } from '../api/client';
import { money, t } from '../lib/i18n';
import { RobotFigure } from './RobotFigure';

/** Architecture comparison view before component selection. */
export interface ArchitectureCardsProps {
  analysis: Analysis;
  draft: Draft;
  isPending: boolean;
  onChoose: (id: ArchitectureId) => void;
}

/** Compare task fit, alternatives, and evidence maturity without a readiness claim. */
export function ArchitectureCards({
  analysis,
  draft,
  isPending,
  onChoose,
}: ArchitectureCardsProps) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-slate-950">
        {t('Compare architectures')}
      </h2>
      <p className="mt-2 text-slate-600">
        {t(
          'Choose the physical approach that fits the mission, not just the robot silhouette.',
        )}
      </p>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {analysis.architectures.map((option) => (
          <article
            key={option.id}
            className={`rounded-xl border p-5 sm:p-6 ${draft.architectureId === option.id ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-white'}`}
          >
            <div className="mb-4 flex items-center gap-5 border-b border-slate-200 pb-4">
              <div className="h-28 w-32 shrink-0">
                <RobotFigure architecture={option.id} />
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                {t(
                  'Concept silhouette. Compare the mission fit and limitations below; this is not a reviewed build.',
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-semibold text-slate-900">
                {t(option.title)}
              </h3>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                {t(
                  option.support === 'exploration-only'
                    ? 'Exploration only'
                    : 'Reviewed template',
                )}
              </span>
            </div>
            <p className="mt-3 text-slate-600">{t(option.description)}</p>
            <p className="mt-4 text-sm font-semibold text-slate-800">
              {t(
                option.fitsRequirements
                  ? 'Fits currently stated requirements'
                  : 'Does not fit all stated requirements',
              )}
            </p>
            <h4 className="mt-4 text-sm font-semibold text-teal-800">
              {t('Why this approach')}
            </h4>
            <ul className="mt-2 list-inside list-disc text-sm text-slate-600">
              {option.reasons.map((reason) => (
                <li key={reason}>{t(reason)}</li>
              ))}
            </ul>
            <h4 className="mt-4 text-sm font-semibold text-slate-800">
              {t('Trade-offs')}
            </h4>
            <ul className="mt-2 list-inside list-disc text-sm text-slate-600">
              {option.tradeoffs.map((tradeoff) => (
                <li key={tradeoff}>{t(tradeoff)}</li>
              ))}
            </ul>
            <button
              disabled={isPending || !option.fitsRequirements}
              onClick={() => onChoose(option.id)}
              className="mt-5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40"
            >
              {t(
                draft.architectureId === option.id
                  ? 'Review selected architecture'
                  : 'Explore this architecture',
              )}
            </button>
          </article>
        ))}
      </div>
      {analysis.architectures.length === 0 && (
        <p className="mt-5 rounded-xl bg-amber-50 p-4 text-amber-900">
          {t(
            'No architecture fits yet. Revisit the mission and its hard requirements.',
          )}
        </p>
      )}
    </section>
  );
}

/** Functional choices, always shown before a product table. */
export interface SubsystemTreeProps {
  analysis: Analysis;
  draft: Draft;
}

/** Explain requirements and dependencies before buying a collection of parts. */
export function SubsystemTree({ analysis, draft }: SubsystemTreeProps) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-slate-950">
        {t('Plan the subsystems')}
      </h2>
      <p className="mt-2 text-slate-600">
        {t(
          'Review the functional choices first. These are conceptual options, not automatically selected products.',
        )}
      </p>
      <ol className="mt-6 grid gap-4 lg:grid-cols-2">
        {analysis.subsystems.map((subsystem) => (
          <li
            key={subsystem.id}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900">
                {t(subsystem.title)}
              </h3>
              {draft.staleSubsystems.includes(subsystem.id) && (
                <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                  {t('Needs reconfirmation')}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {t(subsystem.requirement)}
            </p>
            <h4 className="mt-3 text-xs font-semibold uppercase tracking-wider text-teal-700">
              {t('Conceptual options')}
            </h4>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-700">
              {subsystem.options.map((option) => (
                <li key={option}>{t(option)}</li>
              ))}
            </ul>
            {subsystem.dependsOn.length > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                {t('Depends on:')}{' '}
                {subsystem.dependsOn.map((id) => t(id)).join(', ')}
              </p>
            )}
          </li>
        ))}
      </ol>
      {analysis.subsystems.length === 0 && (
        <p className="mt-5 text-slate-600">
          {t('Choose an architecture to build the functional plan.')}
        </p>
      )}
    </section>
  );
}

/** Architecture-filtered catalog picker, with quantities and evidence disclosure. */
export interface PartsPickerProps {
  analysis: Analysis;
  draft: Draft;
  isPending: boolean;
  onChange: (selections: BuildSelection[]) => void;
}

/** Select stable product IDs; never imply pending evidence is reviewed. */
export function PartsPicker({
  analysis,
  draft,
  isPending,
  onChange,
}: PartsPickerProps) {
  const [filter, setFilter] = useState('');
  const [subsystem, setSubsystem] = useState('all');
  const eligible = analysis.parts.filter(
    (part) =>
      draft.architectureId !== null &&
      part.architectures.includes(draft.architectureId),
  );
  const visible = eligible.filter(
    (part) =>
      (subsystem === 'all' || subsystem === part.subsystem) &&
      `${part.name} ${part.manufacturer}`
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  function update(partId: string, quantity: number) {
    const next = draft.selections.filter((item) => item.partId !== partId);
    if (quantity > 0) next.push({ partId, quantity });
    onChange(next);
  }
  return (
    <section className="mt-10 border-t border-slate-200 pt-8">
      <h2 className="text-2xl font-bold text-slate-950">
        {t('Explore real parts')}
      </h2>
      <p className="mt-2 text-slate-600">
        {t(
          'Products are filtered to this architecture. All catalog entries require evidence review; selections are not purchase-ready.',
        )}
      </p>
      <div className="mt-5 flex flex-wrap gap-4">
        <label className="text-sm font-medium text-slate-700">
          {t('Search parts')}
          <input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="ml-2 rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          {t('Subsystem filter')}
          <select
            value={subsystem}
            onChange={(event) => setSubsystem(event.target.value)}
            className="ml-2 rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="all">{t('All subsystems')}</option>
            {Array.from(new Set(eligible.map((part) => part.subsystem))).map(
              (id) => (
                <option key={id} value={id}>
                  {t(id)}
                </option>
              ),
            )}
          </select>
        </label>
      </div>
      {visible.length === 0 ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-5 text-slate-600">
          {t(
            'No matching catalog parts. Missing coverage is not a complete build.',
          )}
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              {t('Architecture-compatible catalog candidates')}
            </caption>
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                {['Product', 'Evidence', 'Price observation', 'Quantity'].map(
                  (label) => (
                    <th
                      key={label}
                      scope="col"
                      className="px-3 py-3 font-medium"
                    >
                      {t(label)}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visible.map((part) => {
                const selection = draft.selections.find(
                  (item) => item.partId === part.id,
                );
                const productUrl = part.offer?.url ?? part.evidence[0]?.url;
                return (
                  <tr
                    key={part.id}
                    className="border-b border-slate-100 align-top"
                  >
                    <td className="px-3 py-4">
                      <p className="font-semibold text-slate-900">
                        {t(part.name)}
                      </p>
                      <p className="mt-1 text-slate-500">
                        {t(part.manufacturer)} · {t(part.variant)}
                      </p>
                      {productUrl && (
                        <a
                          href={productUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="mt-2 inline-block text-teal-700 underline"
                        >
                          {t('Product / manufacturer source')}
                          <span className="sr-only">
                            {t(' (opens new tab)')}
                          </span>
                        </a>
                      )}
                      <p className="mt-2 text-xs text-slate-500">
                        {t(part.subsystem)}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                        {t(
                          part.reviewStatus === 'pending'
                            ? 'Pending evidence review'
                            : part.reviewStatus === 'build-tested'
                              ? 'Build-tested evidence'
                              : 'Reviewed evidence',
                        )}
                      </span>
                      {part.evidence.map((source) => (
                        <p
                          key={`${source.url}-${source.scope}`}
                          className="mt-2 text-xs text-slate-500"
                        >
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="underline"
                          >
                            {t(source.scope)}
                          </a>{' '}
                          · {t(source.observedAt)}
                        </p>
                      ))}
                    </td>
                    <td className="px-3 py-4">
                      <p>{money(part.offer?.priceCents ?? null)}</p>
                      {part.offer && (
                        <p className="mt-1 text-xs text-slate-500">
                          {t('Observed:')} {t(part.offer.observedAt)} ·{' '}
                          {t(part.offer.stock)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      {selection ? (
                        <div className="space-y-2">
                          <label
                            className="sr-only"
                            htmlFor={`quantity-${part.id}`}
                          >
                            {t('Quantity for')} {t(part.name)}
                          </label>
                          <input
                            id={`quantity-${part.id}`}
                            type="number"
                            min="1"
                            max="1000"
                            value={selection.quantity}
                            disabled={isPending}
                            onChange={(event) => {
                              const quantity = Number(event.target.value);
                              if (
                                Number.isInteger(quantity) &&
                                quantity > 0 &&
                                quantity <= 1000
                              )
                                update(part.id, quantity);
                            }}
                            className="w-20 rounded-lg border border-slate-300 p-2"
                          />
                          <button
                            disabled={isPending}
                            onClick={() => update(part.id, 0)}
                            className="block text-xs text-red-700 underline"
                          >
                            {t('Remove')}
                            <span className="sr-only"> {t(part.name)}</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          disabled={isPending}
                          onClick={() => update(part.id, 1)}
                          className="rounded-lg border border-teal-700 px-3 py-2 text-teal-800 disabled:opacity-50"
                        >
                          {t('Add')}
                          <span className="sr-only"> {t(part.name)}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {draft.selections.some(
        (selection) => !eligible.some((part) => part.id === selection.partId),
      ) && (
        <div
          role="alert"
          className="mt-4 rounded-lg bg-amber-50 p-4 text-amber-900"
        >
          <p>
            {t(
              'Some saved selections are not eligible for this architecture. The whole-build report below includes them; review, remove them, or change the architecture.',
            )}
          </p>
          <button
            disabled={isPending}
            onClick={() =>
              onChange(
                draft.selections.filter((selection) =>
                  eligible.some((part) => part.id === selection.partId),
                ),
              )
            }
            className="mt-3 rounded-lg border border-amber-700 px-3 py-2 text-sm disabled:opacity-50"
          >
            {t('Remove ineligible selections')}
          </button>
        </div>
      )}
    </section>
  );
}

/** Whole-build coverage and dated-price summary, including unknown and stale state. */
export interface BuildReportProps {
  analysis: Analysis;
  draft: Draft;
  isPending: boolean;
  isReadOnly?: boolean;
  onConfirm: () => void;
}

/** Expose unresolved constraints and cost exclusions instead of a false complete total. */
export function BuildReport({
  analysis,
  draft,
  isPending,
  isReadOnly = false,
  onConfirm,
}: BuildReportProps) {
  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6">
      <h2 className="text-xl font-bold text-slate-950">
        {t('Whole-build revalidation')}
      </h2>
      <p className="mt-2 font-medium text-slate-700">
        {t(analysis.report.summary)}
      </p>
      <p className="mt-2 text-sm text-slate-600">
        {t(
          'Planning checks are not a safety certificate, wiring verification, or proof of physical operation.',
        )}
      </p>
      <ul className="mt-4 space-y-3">
        {analysis.report.results.map((result, index) => (
          <li
            key={`${result.rule}-${index}`}
            className="rounded-lg bg-white p-3"
          >
            <div className="flex gap-3">
              <span
                className={`text-xs font-semibold uppercase ${result.status === 'fail' ? 'text-red-700' : result.status === 'unknown' ? 'text-amber-800' : 'text-teal-800'}`}
              >
                {t(result.status)}
              </span>
              <span className="text-xs text-slate-500">
                {t(result.severity)}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-800">{t(result.message)}</p>
            {result.evidence.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                {result.evidence.map((evidence) => t(evidence)).join(' · ')}
              </p>
            )}
          </li>
        ))}
      </ul>
      {draft.staleSubsystems.length > 0 && (
        <div className="mt-5 rounded-lg bg-amber-100 p-4 text-amber-950">
          <p className="text-sm">
            {t('Changed requirements affect:')}{' '}
            {draft.staleSubsystems.map((id) => t(id)).join(', ')}
          </p>
          {!isReadOnly && (
            <button
              onClick={onConfirm}
              disabled={isPending}
              className="mt-3 rounded-lg border border-amber-900 px-3 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {t('I reviewed the affected subsystems — reconfirm')}
            </button>
          )}
        </div>
      )}
      <div className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="font-semibold text-slate-900">
          {t('Cost observations')}
        </h3>
        <p className="mt-2 text-lg font-semibold">
          {t('Known subtotal:')} {money(analysis.bom.knownSubtotalCents)}
        </p>
        <p className="mt-1 text-sm text-amber-900">
          {t(
            analysis.bom.isPriceComplete
              ? 'Selected component prices are observed; this is not a complete project cost.'
              : 'Price coverage incomplete — unknown prices are not zero.',
          )}
        </p>
        {analysis.bom.rows.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {analysis.bom.rows.map((row) => (
              <li key={row.partId}>
                {t(row.name)} × {row.quantity}: {money(row.lineTotalCents)}{' '}
                <span className="text-xs text-slate-500">
                  {row.observedAt
                    ? `${t('Observed:')} ${t(row.observedAt)}`
                    : t('No dated price')}
                  {row.isStale ? ` · ${t('Stale observation')}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">
          {t('Excluded:')}{' '}
          {analysis.bom.exclusions.length
            ? analysis.bom.exclusions.map((item) => t(item)).join(', ')
            : t(
                'Check assembly, shipping, taxes, tooling, and missing components.',
              )}
        </p>
      </div>
    </section>
  );
}
