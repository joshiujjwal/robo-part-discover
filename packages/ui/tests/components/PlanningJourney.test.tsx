import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlanningJourney } from '../../src/components/PlanningJourney';

afterEach(cleanup);

// FAILING
describe('planning-stage orientation', () => {
  it('explains locked stages and enables them only after an architecture is chosen', () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <PlanningJourney
        stage="Mission"
        hasArchitecture={false}
        onSelect={onSelect}
      />,
    );
    expect(
      screen.getByText(
        'Choose an architecture to unlock subsystems and parts.',
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Parts' }));
    expect(onSelect).not.toHaveBeenCalled();
    rerender(
      <PlanningJourney stage="Mission" hasArchitecture onSelect={onSelect} />,
    );
    expect(
      screen.queryByText(
        'Choose an architecture to unlock subsystems and parts.',
      ),
    ).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Parts' }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Parts');
  });

  it('identifies the current decision without marking unanswered stages complete', () => {
    render(
      <PlanningJourney
        stage="Architecture"
        hasArchitecture={false}
        onSelect={vi.fn()}
      />,
    );
    expect(
      screen
        .getByRole('button', { name: 'Architecture' })
        .getAttribute('aria-current'),
    ).toBe('step');
    expect(
      screen.getByText('Compare forms, not just silhouettes.'),
    ).toBeTruthy();
    expect(screen.queryByText(/completed/i)).toBeNull();
  });
});
