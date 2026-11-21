import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('React foundation', () => {
  it('renders accessible controls in the browser test environment', () => {
    render(<button type="button">Start building</button>);

    expect(
      screen.getByRole('button', { name: 'Start building' }),
    ).toBeInstanceOf(HTMLButtonElement);
  });
});
