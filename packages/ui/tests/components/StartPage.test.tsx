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
describe('choosing a robot goal', () => {
  it('offers task-based starting points without making a hardware decision', () => {
    const onStart = vi.fn();
    render(<StartPage isPending={false} onStart={onStart} />);
    const choices = screen.getByRole('group', {
      name: 'Choose a starting point',
    });
    fireEvent.click(
      within(choices).getByRole('button', {
        name: 'humanoid that talks and waves',
      }),
    );
    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      'humanoid that talks and waves',
    );
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('submits the custom task without surrounding whitespace', () => {
    const onStart = vi.fn();
    render(<StartPage isPending={false} onStart={onStart} />);
    fireEvent.change(screen.getByLabelText('What would you like to build?'), {
      target: { value: '  Inspect my apartment  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Explore my goal' }));
    expect(onStart).toHaveBeenCalledExactlyOnceWith('Inspect my apartment');
  });

  it('locks the goal input and starting choices while a request is pending', () => {
    const onStart = vi.fn();
    render(<StartPage isPending onStart={onStart} />);
    expect(
      screen
        .getByLabelText('What would you like to build?')
        .hasAttribute('disabled'),
    ).toBe(true);
    fireEvent.click(
      screen.getByRole('button', { name: 'humanoid that talks and waves' }),
    );
    expect(onStart).not.toHaveBeenCalled();
    expect(
      screen
        .getByRole('button', { name: 'Starting…' })
        .hasAttribute('disabled'),
    ).toBe(true);
  });
});
