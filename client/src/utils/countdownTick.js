// How often the refresh ring (CountdownCircle.jsx) moves.
//
// The ring is 32px across, about 90px around, so a step smaller than half a
// pixel can't be seen. Redrawing faster than that only costs a wall display
// frames: at a fixed 100ms, a few widgets on a Raspberry Pi kept it painting
// all day.

export const RING_STEPS = 180;
export const MIN_TICK_MS = 100;
// Still looks at the clock this often on a long interval, so a display that
// was asleep notices an overdue refresh soon after it wakes.
export const MAX_TICK_MS = 10 * 1000;

/**
 * Milliseconds until the ring next needs a look: one visible step, or less
 * when the refresh is due sooner, so it still fires on time.
 */
export const nextTickMs = (refreshInterval, elapsed) => {
  const step = Math.min(MAX_TICK_MS, Math.max(MIN_TICK_MS, refreshInterval / RING_STEPS));
  return Math.max(0, Math.min(step, refreshInterval - elapsed));
};
