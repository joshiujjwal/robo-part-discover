import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StartPage } from '../../src/components/StartPage';

afterEach(cleanup);

// FAILING
describe('visual task selection', () => {
  it('shows recognizable task scenes while preserving task-only mission creation', () => {
    const onStart = vi.fn();
    render(<StartPage isPending={false} onStart={onStart} />);
    const choices = screen.getByRole('group', {
      name: 'Choose a starting point',
    });
    expect(within(choices).getAllByRole('img')).toHaveLength(4);
    expect(
      within(choices).getByRole('img', {
        name: 'Plant-watering robot concept',
      }),
    ).toBeTruthy();
    expect(within(choices).getByText('Water plants')).toBeTruthy();
    fireEvent.click(
      within(choices).getByRole('button', {
        name: 'a robot that waters plants in my apartment',
      }),
    );
    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      'a robot that waters plants in my apartment',
    );
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('keeps illustrated starting points unavailable while a goal is being created', () => {
    render(<StartPage isPending onStart={vi.fn()} />);
    const choices = screen.getByRole('group', {
      name: 'Choose a starting point',
    });
    for (const button of within(choices).getAllByRole('button')) {
      expect(button.hasAttribute('disabled')).toBe(true);
    }
    expect(
      within(choices).getByText('Concepts to explore, not ready-to-buy kits.'),
    ).toBeTruthy();
  });
});
