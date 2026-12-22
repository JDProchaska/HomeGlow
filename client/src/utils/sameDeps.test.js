import { describe, expect, it } from 'vitest';
import { sameDeps } from './sameDeps.js';

describe('sameDeps', () => {
  it('is true only when every value is the same one', () => {
    const events = [];
    expect(sameDeps([events, 'month', NaN], [events, 'month', NaN])).toBe(true);
    expect(sameDeps([events, 'month'], [[], 'month'])).toBe(false);
    expect(sameDeps([events, 'month'], [events, 'week'])).toBe(false);
  });

  it('is false for lists of different lengths', () => {
    expect(sameDeps([1], [1, undefined])).toBe(false);
  });
});
