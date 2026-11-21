import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TemplatePicker } from '../../src/components/TemplatePicker';
import { draft } from '../fixtures/draft';
import type { TemplateOption } from '@robo-part-discover/api/types';

const option = {
  template: {
    id: 'starter',
    name: 'Source-linked starter',
    description: 'A documented kit configuration, not a verified build.',
    architectureId: 'wheeled',
    capabilities: ['line-following'],
    requirements: {
      purposes: ['learning'],
      mobility: 'wheeled',
      environments: ['indoor-flat'],
      controls: ['programmed'],
    },
    parts: [{ partId: 'kit', quantity: 1 }],
    evidence: [
      {
        url: 'https://example.com/source',
        scope: 'Test source',
        observedAt: '2026-11-21',
      },
    ],
    missingInformation: ['Charging equipment needs review'],
    reviewStatus: 'pending',
    reviewRecord: null,
  },
  canApply: true,
  reasons: [],
} satisfies TemplateOption;

describe('starter template selection', () => {
  it('shows pending review and lets a user explicitly choose the known configuration', () => {
    const onApply = vi.fn();
    render(
      <TemplatePicker
        options={[option]}
        draft={draft}
        isPending={false}
        onApply={onApply}
      />,
    );
    expect(screen.getByText('Pending build review')).toBeTruthy();
    expect(screen.getByText('Charging equipment needs review')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Use starter configuration' }),
    );
    expect(onApply).toHaveBeenCalledWith('starter');
  });

  it('explains why an incomplete or incompatible template cannot be selected', () => {
    const onApply = vi.fn();
    render(
      <TemplatePicker
        options={[
          {
            ...option,
            canApply: false,
            reasons: ['Confirm control before applying this template.'],
          },
        ]}
        draft={draft}
        isPending={false}
        onApply={onApply}
      />,
    );
    expect(
      screen.getByText('Confirm control before applying this template.'),
    ).toBeTruthy();
    const button = screen.getByRole('button', {
      name: 'Use starter configuration',
    });
    expect(button.hasAttribute('disabled')).toBe(true);
    fireEvent.click(button);
    expect(onApply).not.toHaveBeenCalled();
  });
});
