/**
 * Row pitch in px: one row's height plus the gap below it. The same for every
 * theme gap, so a theme never moves a widget off its grid lines; a widget
 * spanning h rows is h * GRID_PITCH - gap tall, whatever the gap. Only
 * fitGridMetrics below draws a tab with another one.
 */
export const GRID_PITCH = 116;

/** The gaps a theme may choose (--hg-grid-gap). Anything else falls back. */
export const GRID_GAPS = [0, 8, 16, 24];

export const DEFAULT_GRID_GAP = 16;

export function gridMetricsFromGap(raw) {
  const parsed = Number.parseFloat(raw);
  const gap = GRID_GAPS.includes(parsed) ? parsed : DEFAULT_GRID_GAP;
  return { gap, rowHeight: GRID_PITCH - gap };
}

/** Read the active theme's gap from the root element's --hg-grid-gap. */
export function readGridMetrics(root = typeof document !== 'undefined' ? document.documentElement : null) {
  if (!root || typeof getComputedStyle !== 'function') {
    return gridMetricsFromGap();
  }
  return gridMetricsFromGap(getComputedStyle(root).getPropertyValue('--hg-grid-gap'));
}

/** Px around the grid, and kept free below it for the floating dock. */
export const GRID_PAGE_PADDING = 16;
export const DOCK_CLEARANCE = 80;

/** Pixel shift (utils/displayDim.js) moves the page down by up to this. */
const PIXEL_SHIFT_ROOM = 4;

/** Rows are never drawn shorter than this; a taller tab scrolls instead. */
export const MIN_FIT_PITCH = 87; // three quarters of GRID_PITCH

/** Nor taller than this, when they grow into the dock's space. */
export const MAX_GROW_PITCH = 145; // five quarters of GRID_PITCH

/** How many rows a layout reaches down. */
export function layoutRows(layout = []) {
  return layout.reduce((rows, item) => Math.max(rows, item.y + item.h), 0);
}

/**
 * The metrics to draw `rows` rows with on a screen `height` px tall. A tab
 * that runs a little past the bottom gets shorter rows, so all of it shows
 * above the dock without scrolling. One that fits, or that would need rows
 * under MIN_FIT_PITCH, keeps the normal metrics.
 *
 * With `dockHidden`, rows grow toward the bottom of the screen, up to
 * MAX_GROW_PITCH. A tab that scrolls is left alone, so its size and scroll
 * position don't change by themselves.
 *
 * With `dockOverlay`, the dock is drawn over the widgets: rows fill the same
 * height as with it hidden, whether or not it is. A tab too tall for that
 * scrolls, and keeps the clearance so its last row can be scrolled clear.
 *
 * `clearance` is the px to keep free below the grid.
 */
export function fitGridMetrics(metrics, { rows, height, dockHidden = false, dockOverlay = false }) {
  const { gap, rowHeight } = metrics;
  const normal = { gap, rowHeight, clearance: DOCK_CLEARANCE };
  if (!(rows > 0) || !(height > 0)) return normal;
  const pitchFor = (clearance) => Math.floor(
    (height - GRID_PAGE_PADDING - clearance - PIXEL_SHIFT_ROOM + gap) / rows
  );
  const pitch = pitchFor(dockOverlay ? GRID_PAGE_PADDING : DOCK_CLEARANCE);
  if (pitch < MIN_FIT_PITCH) return normal;
  if (dockHidden || dockOverlay) {
    const grown = Math.min(MAX_GROW_PITCH, pitchFor(GRID_PAGE_PADDING));
    return { gap, rowHeight: grown - gap, clearance: GRID_PAGE_PADDING };
  }
  if (pitch >= rowHeight + gap) return normal;
  return { ...normal, rowHeight: pitch - gap };
}
