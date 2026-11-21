import type { Draft, TemplateOption } from '@robo-part-discover/api/types';
import { t } from '../lib/i18n';

/** Starter selection never changes the user's mission or bypasses evidence review. */
export interface TemplatePickerProps {
  options: TemplateOption[];
  draft: Draft;
  isPending: boolean;
  onApply: (id: string) => void;
}

/** Shows known configurations and useful references before individual part selection. */
export function TemplatePicker({
  options,
  draft,
  isPending,
  onApply,
}: TemplatePickerProps) {
  if (options.length === 0) return null;
  return (
    <section className="mt-8 border-t border-slate-200 pt-7">
      <h2 className="text-2xl font-bold text-slate-950">
        {t('Starter configurations')}
      </h2>
      <p className="mt-2 text-slate-600">
        {t(
          'Start from known quantities instead of assembling an unrelated shopping list. Applying a configuration does not approve its safety or complete its review.',
        )}
      </p>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {options.map(({ template, canApply, reasons }) => (
          <article
            key={template.id}
            className="rounded-xl border border-slate-200 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">{t(template.name)}</h3>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                {t(
                  template.reviewStatus === 'pending'
                    ? 'Pending build review'
                    : 'Review record available',
                )}
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {t(template.description)}
            </p>
            <p className="mt-3 text-sm">
              <span className="font-semibold">{t('Documented scope:')}</span>{' '}
              {template.capabilities
                .map((capability) => t(capability))
                .join(', ')}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {t('Known parts:')} {template.parts.length}
            </p>
            <h4 className="mt-4 text-sm font-semibold text-amber-900">
              {t('Still needs review')}
            </h4>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">
              {template.missingInformation.map((information) => (
                <li key={information}>{t(information)}</li>
              ))}
            </ul>
            {reasons.length > 0 && (
              <div className="mt-4 rounded-lg bg-slate-50 p-3">
                <h4 className="text-sm font-semibold">
                  {t('Before you can apply this')}
                </h4>
                <ul className="mt-2 space-y-1 text-sm text-slate-600">
                  {reasons.map((reason) => (
                    <li key={reason}>{t(reason)}</li>
                  ))}
                </ul>
              </div>
            )}
            <ul className="mt-4 space-y-2 text-xs text-teal-800">
              {template.evidence.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="underline"
                  >
                    {t(source.scope)}
                  </a>{' '}
                  <span className="text-slate-500">
                    {t('Observed:')} {source.observedAt}
                  </span>
                </li>
              ))}
            </ul>
            {draft.templateId === template.id && (
              <p
                role="status"
                className="mt-3 text-sm font-semibold text-teal-800"
              >
                {t('Selected starter; review the complete build below.')}
              </p>
            )}
            <button
              disabled={isPending || !canApply}
              onClick={() => onApply(template.id)}
              className="mt-5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40"
            >
              {t(
                template.parts.length === 0
                  ? 'Reference only — no parts list'
                  : 'Use starter configuration',
              )}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
