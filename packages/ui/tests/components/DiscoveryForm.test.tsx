import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DiscoveryForm } from '../../src/components/DiscoveryForm';
import { draft } from '../fixtures/draft';

describe('capability-dependent discovery', () => {
  it('asks payload and reach only for grasping and privacy for speech or perception', () => {
    render(
      <DiscoveryForm
        brief={draft.brief}
        questions={[]}
        isPending={false}
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('Speech and perception privacy')).toBeTruthy();
    expect(screen.queryByLabelText('Payload (kg)')).toBeNull();
    fireEvent.click(screen.getByLabelText('Grasping'));
    expect(screen.getByLabelText('Payload (kg)')).toBeTruthy();
    expect(screen.getByLabelText('Reach (mm)')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Speech'));
    expect(screen.queryByLabelText('Speech and perception privacy')).toBeNull();
    fireEvent.click(screen.getByLabelText('Perception'));
    expect(screen.getByLabelText('Speech and perception privacy')).toBeTruthy();
  });

  it('submits blank budget and payload as unknown rather than zero', () => {
    const onSubmit = vi.fn();
    render(
      <DiscoveryForm
        brief={{ ...draft.brief, capabilities: ['grasping'] }}
        questions={[]}
        isPending={false}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save mission & compare architectures',
      }),
    );
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        budgetCents: null,
        payloadKg: null,
        reachMm: null,
        purpose: 'unknown',
      }),
    );
  });

  it('accepts decimal USD amounts without floating-point cent errors', () => {
    const onSubmit = vi.fn();
    render(
      <DiscoveryForm
        brief={draft.brief}
        questions={[]}
        isPending={false}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.change(screen.getByLabelText('Budget (USD)'), {
      target: { value: '0.29' },
    });
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save mission & compare architectures',
      }),
    );
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ budgetCents: 29 }),
    );
  });
});
