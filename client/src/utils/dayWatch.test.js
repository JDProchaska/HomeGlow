import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_CHECK_MS, watchDay } from './dayWatch.js';

const page = () => Object.assign(new EventTarget(), { visibilityState: 'visible' });

describe('watchDay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('says so once, soon after midnight', () => {
    const onNewDay = vi.fn();
    const stop = watchDay(onNewDay, page());
    vi.advanceTimersByTime(59 * 1000);
    expect(onNewDay).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DAY_CHECK_MS + 1000);
    expect(onNewDay).toHaveBeenCalledTimes(1);
    const [now, before] = onNewDay.mock.calls[0];
    expect([now.getFullYear(), now.getDate()]).toEqual([2027, 1]);
    expect([before.getFullYear(), before.getDate()]).toEqual([2026, 31]);
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(onNewDay).toHaveBeenCalledTimes(1);
    stop();
  });

  it('checks as soon as the page is shown again', () => {
    const onNewDay = vi.fn();
    const doc = page();
    const stop = watchDay(onNewDay, doc);
    vi.setSystemTime(new Date(2027, 0, 2, 8, 0, 0));
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(onNewDay).toHaveBeenCalledTimes(1);
    stop();
  });

  it('stops when unsubscribed', () => {
    const onNewDay = vi.fn();
    watchDay(onNewDay, page())();
    vi.advanceTimersByTime(24 * 60 * 60 * 1000);
    expect(onNewDay).not.toHaveBeenCalled();
  });
});
