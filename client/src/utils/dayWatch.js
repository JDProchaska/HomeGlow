import { isSameLocalCalendarDay } from './calendarIdleReturn.js';
import { watchPageVisibility } from './pageVisibility.js';

// How often a display looks at the date. Looking, rather than one timer set
// for midnight, also catches a clock corrected after startup (a Raspberry Pi
// has none of its own) and a display that slept through midnight.
export const DAY_CHECK_MS = 30 * 1000;

/**
 * Calls `onNewDay(now, before)` when this display's date changes: `before` is
 * a time on the day it was. Returns the unsubscribe.
 */
export function watchDay(onNewDay, doc = document) {
  let day = new Date();
  const check = () => {
    const now = new Date();
    if (isSameLocalCalendarDay(day, now)) return;
    const before = day;
    day = now;
    onNewDay(now, before);
  };
  const timer = setInterval(check, DAY_CHECK_MS);
  const unwatch = watchPageVisibility(doc, (visible) => { if (visible) check(); });
  return () => {
    clearInterval(timer);
    unwatch();
  };
}
