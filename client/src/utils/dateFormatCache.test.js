import { describe, expect, it } from 'vitest';
import { cachedDateFormat } from './dateFormatCache.js';

const day = (timeZone) => ({ timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });

describe('cachedDateFormat', () => {
  it('reuses a formatter for the same locale and options', () => {
    expect(cachedDateFormat('en-CA', day('UTC'))).toBe(cachedDateFormat('en-CA', day('UTC')));
  });

  it('keeps time zones apart', () => {
    const date = new Date('2026-12-23T03:00:00Z');
    expect(cachedDateFormat('en-CA', day('UTC')).format(date)).toBe('2026-12-23');
    expect(cachedDateFormat('en-CA', day('America/New_York')).format(date)).toBe('2026-12-22');
  });

  it('throws for an unknown time zone every time', () => {
    expect(() => cachedDateFormat('en-CA', day('Not/AZone'))).toThrow();
    expect(() => cachedDateFormat('en-CA', day('Not/AZone'))).toThrow();
  });
});
