import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExampleProjects } from '../../src/components/ExampleProjects';

afterEach(cleanup);

describe('example project planning', () => {
  it('breaks apartment plant watering into decisions before starting an editable mission', () => {
    const onStart = vi.fn();
    render(<ExampleProjects isPending={false} onStart={onStart} />);
    const project = screen.getByRole('article', {
      name: 'Water apartment plants',
    });
    expect(within(project).getByText('Water delivery')).toBeTruthy();
    expect(within(project).getByText(/fixed drip system/i)).toBeTruthy();
    expect(
      within(project).getByText(/No cost estimate or reviewed BOM/),
    ).toBeTruthy();
    expect(onStart).not.toHaveBeenCalled();
    fireEvent.click(
      within(project).getByRole('button', { name: 'Use this as my mission' }),
    );
    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/wheeled robot.*water.*apartment/i),
    );
  });

  it('links the LeRobot arm example to its upstream project and hardware guide', () => {
    render(<ExampleProjects isPending={false} onStart={vi.fn()} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Teach a tabletop arm' }),
    );
    const project = screen.getByRole('article', {
      name: 'Teach a tabletop arm',
    });
    expect(
      within(project)
        .getByRole('link', { name: /^LeRobot project/ })
        .getAttribute('href'),
    ).toBe('https://github.com/huggingface/lerobot');
    expect(
      within(project)
        .getByRole('link', { name: /^SO-101 hardware guide/ })
        .getAttribute('href'),
    ).toBe('https://huggingface.co/docs/lerobot/so101');
    expect(
      within(project).getByText(/not installed or run by this app/i),
    ).toBeTruthy();
  });

  it('distinguishes UMI demonstration capture from the robot needed to deploy a policy', () => {
    const onStart = vi.fn();
    render(<ExampleProjects isPending={false} onStart={onStart} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Capture UMI demonstrations' }),
    );
    const project = screen.getByRole('article', {
      name: 'Capture UMI demonstrations',
    });
    expect(
      within(project).getByRole('img', {
        name: 'Hand-held demonstration capture rig',
      }),
    ).toBeTruthy();
    expect(
      within(project).getByText(
        /^UMI is a demonstration.*not an autonomous robot/i,
      ),
    ).toBeTruthy();
    fireEvent.click(
      within(project).getByRole('button', {
        name: 'Plan the robot deployment',
      }),
    );
    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('robot-arm deployment'),
    );
  });

  it('prevents switching or restarting an example while the mission request is pending', () => {
    const onStart = vi.fn();
    render(<ExampleProjects isPending onStart={onStart} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Teach a tabletop arm' }),
    );
    expect(
      screen.getByRole('article', { name: 'Water apartment plants' }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Use this as my mission' }),
    );
    expect(onStart).not.toHaveBeenCalled();
  });
});
