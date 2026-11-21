import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  BuildReport,
  PartsPicker,
  SubsystemTree,
} from '../../src/components/BuildPlan';
import type { Analysis } from '../../src/api/client';
import { draft } from '../fixtures/draft';

const analysis: Analysis = {
  draft,
  questions: [],
  architectures: [],
  parts: [],
  subsystems: [
    {
      id: 'power',
      title: 'Power system',
      requirement: 'Match supply and load',
      options: ['Regulated bench supply', 'Battery and regulator'],
      dependsOn: ['control'],
    },
  ],
  report: {
    isComplete: false,
    summary: 'Unknown electrical coverage',
    results: [
      {
        rule: 'voltage',
        status: 'unknown',
        severity: 'critical',
        message: 'Supply voltage is unconfirmed',
        evidence: [],
      },
    ],
  },
  bom: {
    rows: [
      {
        partId: 'missing',
        name: 'Selected unknown part',
        quantity: 1,
        unitPriceCents: null,
        lineTotalCents: null,
        observedAt: null,
        isStale: false,
      },
    ],
    knownSubtotalCents: 0,
    isPriceComplete: false,
    exclusions: ['Shipping', 'Assembly'],
  },
};

describe('subsystems and honest whole-build coverage', () => {
  it('shows conceptual choices before catalog selection and labels stale subsystem decisions', () => {
    render(
      <SubsystemTree
        analysis={analysis}
        draft={{ ...draft, staleSubsystems: ['power'] }}
      />,
    );
    expect(screen.getByText('Regulated bench supply')).toBeTruthy();
    expect(screen.getByText('Battery and regulator')).toBeTruthy();
    expect(screen.getByText('Needs reconfirmation')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('keeps unknown prices and failed coverage visible when reconfirming changed subsystems', () => {
    const onConfirm = vi.fn();
    render(
      <BuildReport
        analysis={analysis}
        draft={{ ...draft, staleSubsystems: ['power'] }}
        isPending={false}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByText('Supply voltage is unconfirmed')).toBeTruthy();
    expect(screen.getByText(/Selected unknown part × 1: Unknown/)).toBeTruthy();
    expect(
      screen.getByText(
        'Price coverage incomplete — unknown prices are not zero.',
      ),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', {
        name: 'I reviewed the affected subsystems — reconfirm',
      }),
    );
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('allows explicit removal of selections no longer eligible for the chosen architecture', () => {
    const onChange = vi.fn();
    render(
      <PartsPicker
        analysis={analysis}
        draft={{
          ...draft,
          architectureId: 'torso',
          selections: [{ partId: 'missing', quantity: 1 }],
        }}
        isPending={false}
        onChange={onChange}
      />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove ineligible selections' }),
    );
    expect(onChange).toHaveBeenCalledWith([]);
  });
});
