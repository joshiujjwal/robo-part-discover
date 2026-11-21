import { describe, expect, it } from 'vitest';

describe('Node foundation', () => {
  it('supports structured cloning and UTF-8 text without additional dependencies', () => {
    const original = { goal: 'Build a robot', constraints: ['safe'] };
    const copy = structuredClone(original);
    copy.constraints.push('affordable');

    expect(original.constraints).toEqual(['safe']);
    expect(
      new TextDecoder().decode(new TextEncoder().encode(original.goal)),
    ).toBe(original.goal);
  });
});
