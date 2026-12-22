import { describe, expect, it } from 'vitest';
import { MAX_TICK_MS, MIN_TICK_MS, nextTickMs } from './countdownTick.js';

const MINUTE = 60 * 1000;

describe('nextTickMs', () => {
  it('moves the ring one visible step at a time', () => {
    expect(nextTickMs(15 * MINUTE, 0)).toBe(5000);
  });

  it('stays within its limits for very short and very long intervals', () => {
    expect(nextTickMs(5000, 0)).toBe(MIN_TICK_MS);
    expect(nextTickMs(24 * 60 * MINUTE, 0)).toBe(MAX_TICK_MS);
  });

  it('never sleeps past the refresh', () => {
    expect(nextTickMs(15 * MINUTE, 15 * MINUTE - 1200)).toBe(1200);
  });

  it('is due at once when the refresh is overdue', () => {
    expect(nextTickMs(15 * MINUTE, 20 * MINUTE)).toBe(0);
  });
});
