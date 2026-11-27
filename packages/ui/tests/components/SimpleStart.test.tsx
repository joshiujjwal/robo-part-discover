import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StartPage } from '../../src/components/StartPage';

afterEach(cleanup);

describe('a focused starting experience', () => {
  it('keeps example builds and robot-form explanations optional rather than competing with the goal', () => {
    render(<StartPage isPending={false} onStart={vi.fn()} />);
    const examples = screen
      .getByText('Browse example projects')
      .closest('details');
    const explanation = screen
      .getByText('Why choose the job before the robot shape?')
      .closest('details');
    expect(examples).toBeTruthy();
    expect(examples?.open).toBe(false);
    expect(explanation?.open).toBe(false);
    fireEvent.click(screen.getByText('Browse example projects'));
    expect(examples?.open).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Water apartment plants' }),
    ).toBeTruthy();
  });

  it('lets a builder start a plant-watering task directly without reading an example breakdown', () => {
    const onStart = vi.fn();
    render(<StartPage isPending={false} onStart={onStart} />);
    fireEvent.click(
      screen.getByRole('button', {
        name: 'a robot that waters plants in my apartment',
      }),
    );
    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      'a robot that waters plants in my apartment',
    );
  });
});
