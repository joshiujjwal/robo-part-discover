import { useState } from 'react';
import {
  missionBriefSchema,
  type Capability,
  type MissionBrief,
} from '@robo-part-discover/api/types';
import type { Analysis } from '../api/client';
import { t } from '../lib/i18n';

const LABELS: Record<string, string> = {
  unknown: 'Unknown',
  any: 'Any morphology',
  learning: 'Learning',
  interaction: 'Human interaction',
  research: 'Research',
  manipulation: 'Manipulation',
  inspection: 'Inspection',
  humanoid: 'Humanoid',
  wheeled: 'Wheeled',
  arm: 'Arm',
  drone: 'Drone',
  preferred: 'Preferred',
  required: 'Required',
  stationary: 'Stationary',
  walking: 'Walking',
  flying: 'Flying',
  'indoor-flat': 'Indoor, flat floor',
  outdoor: 'Outdoor',
  tabletop: 'Tabletop',
  teleoperated: 'Teleoperated',
  programmed: 'Programmed',
  autonomous: 'Autonomous',
  beginner: 'Beginner',
  advanced: 'Advanced',
  'local-only': 'Local only',
  'cloud-allowed': 'Cloud allowed',
  speech: 'Speech',
  gestures: 'Gestures',
  grasping: 'Grasping',
  navigation: 'Navigation',
  'line-following': 'Line following',
  perception: 'Perception',
};
const FIELD_CLASS =
  'mt-2 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-300';

interface SelectFieldProps {
  name: string;
  label: string;
  value: string;
  options: readonly string[];
  question?: string;
}

function SelectField({
  name,
  label,
  value,
  options,
  question,
}: SelectFieldProps) {
  return (
    <label className="text-sm font-medium text-slate-700">
      {t(question ?? label)}
      <select
        aria-label={t(label)}
        name={name}
        defaultValue={value}
        className={FIELD_CLASS}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {t(LABELS[option] ?? option)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Editable requirements and deterministic discovery questions. */
export interface DiscoveryFormProps {
  brief: MissionBrief;
  questions: Analysis['questions'];
  isPending: boolean;
  onSubmit: (brief: MissionBrief) => void;
}

/** Keep unconfirmed values explicit and ask capability-dependent questions. */
export function DiscoveryForm({
  brief,
  questions,
  isPending,
  onSubmit,
}: DiscoveryFormProps) {
  const [capabilities, setCapabilities] = useState<Capability[]>(
    brief.capabilities,
  );
  const [error, setError] = useState<string | null>(null);
  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    function number(name: string, multiplier = 1) {
      const value = data.get(name);
      return value === null || value === '' ? null : Number(value) * multiplier;
    }
    const budget = data.get('budget');
    let budgetCents: number | null = null;
    if (budget !== null && budget !== '') {
      if (typeof budget !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(budget)) {
        budgetCents = Number.NaN;
      } else {
        const [dollars, cents = ''] = budget.split('.');
        budgetCents = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
      }
    }
    const result = missionBriefSchema.safeParse({
      ...brief,
      description: data.get('description'),
      purpose: data.get('purpose'),
      morphology: data.get('morphology'),
      morphologyStrength: data.get('morphologyStrength'),
      mobility: data.get('mobility'),
      capabilities,
      budgetCents,
      environment: data.get('environment'),
      control: data.get('control'),
      skill: data.get('skill'),
      runtimeMinutes: number('runtime'),
      ...(capabilities.includes('grasping')
        ? { payloadKg: number('payload'), reachMm: number('reach') }
        : {}),
      ...(capabilities.some(
        (capability) => capability === 'speech' || capability === 'perception',
      )
        ? { privacy: data.get('privacy') }
        : {}),
    });
    if (!result.success) {
      setError(
        'Check the mission values. Quantities must be non-negative and budget must have at most two decimal places.',
      );
      return;
    }
    setError(null);
    onSubmit(result.data);
  }
  return (
    <section>
      <h2 className="text-2xl font-bold text-slate-950">
        {t('Define the mission')}
      </h2>
      <p className="mt-2 text-slate-600">
        {t(
          'Tell us what you know. Leave the rest as Unknown and you can come back to it later.',
        )}
      </p>
      {questions.length > 0 && (
        <details className="mt-4 text-sm text-slate-700">
          <summary className="min-h-11 cursor-pointer font-semibold">
            {t('Need help deciding what matters?')}
          </summary>
          <ul className="mt-2 space-y-2">
            {questions.slice(0, 3).map((question) => (
              <li key={question.field}>
                <p className="text-sm font-medium text-teal-900">
                  {t(question.title)}
                </p>
                <p className="text-sm text-teal-800">{t(question.why)}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
      <form
        className="mt-6 space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <label className="block text-sm font-medium text-slate-700">
          {t('Mission description')}
          <textarea
            name="description"
            defaultValue={brief.description}
            required
            maxLength={2000}
            rows={2}
            className={FIELD_CLASS}
          />
        </label>
        <fieldset>
          <legend className="font-semibold text-slate-900">
            {t('The job and the shape')}
          </legend>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'You do not need to choose a shape yet. Start with what it should accomplish.',
            )}
          </p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <SelectField
              name="purpose"
              label="Purpose"
              question="What is it for?"
              value={brief.purpose}
              options={missionBriefSchema.shape.purpose.options}
            />
            <SelectField
              name="morphology"
              label="Morphology"
              question="Do you have a robot shape in mind?"
              value={brief.morphology}
              options={missionBriefSchema.shape.morphology.options}
            />
            <SelectField
              name="morphologyStrength"
              label="Morphology preference strength"
              question="Must it have that shape?"
              value={brief.morphologyStrength}
              options={missionBriefSchema.shape.morphologyStrength.options}
            />
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-semibold text-slate-900">
            {t('Where and how it works')}
          </legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <SelectField
              name="mobility"
              label="Mobility"
              question="How should it move?"
              value={brief.mobility}
              options={missionBriefSchema.shape.mobility.options}
            />
            <SelectField
              name="environment"
              label="Environment"
              question="Where will it work?"
              value={brief.environment}
              options={missionBriefSchema.shape.environment.options}
            />
            <SelectField
              name="control"
              label="Control"
              question="How will you control it?"
              value={brief.control}
              options={missionBriefSchema.shape.control.options}
            />
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-semibold text-slate-900">
            {t('Your practical limits')}
          </legend>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              'Leave unconfirmed limits blank. A missing budget or runtime is not zero.',
            )}
          </p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-medium text-slate-700">
              {t('Budget (USD)')}
              <input
                name="budget"
                type="number"
                min="0"
                max="1000000"
                step="0.01"
                placeholder={t('Unknown')}
                defaultValue={
                  brief.budgetCents === null ? '' : brief.budgetCents / 100
                }
                className={FIELD_CLASS}
              />
            </label>
            <SelectField
              name="skill"
              label="Build experience"
              value={brief.skill}
              options={missionBriefSchema.shape.skill.options}
            />
            <label className="text-sm font-medium text-slate-700">
              {t('Runtime (minutes)')}
              <input
                name="runtime"
                type="number"
                min="0"
                step="1"
                placeholder={t('Unknown')}
                defaultValue={brief.runtimeMinutes ?? ''}
                className={FIELD_CLASS}
              />
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold text-slate-800">
            {t('Capabilities')}
          </legend>
          <div className="mt-3 flex flex-wrap gap-3">
            {missionBriefSchema.shape.capabilities.element.options.map(
              (capability) => (
                <label
                  key={capability}
                  className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm has-[:checked]:border-teal-600 has-[:checked]:bg-teal-50 has-[:checked]:text-teal-950"
                >
                  <input
                    type="checkbox"
                    checked={capabilities.includes(capability)}
                    onChange={(event) =>
                      setCapabilities(
                        event.target.checked
                          ? [...capabilities, capability]
                          : capabilities.filter((item) => item !== capability),
                      )
                    }
                    className="accent-teal-700"
                  />
                  {t(LABELS[capability])}
                </label>
              ),
            )}
          </div>
        </fieldset>
        {capabilities.includes('grasping') && (
          <fieldset className="grid gap-5 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <legend className="font-semibold text-slate-800">
              {t('Manipulation requirements')}
            </legend>
            <label className="text-sm">
              {t('Payload (kg)')}
              <input
                type="number"
                name="payload"
                min="0"
                step="any"
                defaultValue={brief.payloadKg ?? ''}
                placeholder={t('Unknown')}
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-sm">
              {t('Reach (mm)')}
              <input
                type="number"
                name="reach"
                min="0"
                step="any"
                defaultValue={brief.reachMm ?? ''}
                placeholder={t('Unknown')}
                className={FIELD_CLASS}
              />
            </label>
          </fieldset>
        )}
        {capabilities.some(
          (capability) =>
            capability === 'speech' || capability === 'perception',
        ) && (
          <SelectField
            name="privacy"
            label="Speech and perception privacy"
            value={brief.privacy}
            options={missionBriefSchema.shape.privacy.options}
          />
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {t(error)}
          </p>
        )}
        <button
          disabled={isPending}
          className="rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {t(
            isPending
              ? 'Revalidating…'
              : 'Save mission & compare architectures',
          )}
        </button>
        <p className="text-xs text-slate-500">
          {t(
            'Changes invalidate affected subsystems. Confirm them again after reviewing the whole build.',
          )}
        </p>
      </form>
    </section>
  );
}
