import { describe, it, expect, vi, afterEach } from 'vitest';
import { GRID_PITCH, fitGridMetrics, gridMetricsFromGap, layoutRows, readGridMetrics } from './gridMetrics.js';

describe('gridMetricsFromGap', () => {
  it('keeps the Classic grid: 16px gap, 100px rows', () => {
    expect(gridMetricsFromGap('16px')).toEqual({ gap: 16, rowHeight: 100 });
  });

  it('holds the row pitch fixed for every allowed gap', () => {
    for (const gap of ['0', '8px', '16px', '24px']) {
      const metrics = gridMetricsFromGap(gap);
      expect(metrics.rowHeight + metrics.gap).toBe(GRID_PITCH);
    }
  });

  it('falls back to 16px for a missing or unsupported gap', () => {
    for (const raw of [undefined, '', ' ', '12px', '-8px', 'auto', '1e3']) {
      expect(gridMetricsFromGap(raw)).toEqual({ gap: 16, rowHeight: 100 });
    }
  });
});

describe('readGridMetrics', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads --hg-grid-gap from the root element', () => {
    const root = {};
    vi.stubGlobal('getComputedStyle', (el) => ({
      getPropertyValue: (name) => (el === root && name === '--hg-grid-gap' ? ' 8px' : ''),
    }));
    expect(readGridMetrics(root)).toEqual({ gap: 8, rowHeight: 108 });
  });

  it('falls back without a DOM', () => {
    expect(readGridMetrics(null)).toEqual({ gap: 16, rowHeight: 100 });
  });
});

describe('fitGridMetrics', () => {
  const normal = { gap: 16, rowHeight: 100, clearance: 80 };

  it('leaves a tab that already fits alone', () => {
    expect(fitGridMetrics(normal, { rows: 8, height: 1080 })).toEqual(normal);
  });

  it('shortens the rows of a tab that runs a little past the screen', () => {
    for (const gap of [0, 8, 16, 24]) {
      const fitted = fitGridMetrics(gridMetricsFromGap(gap), { rows: 9, height: 1080 });
      expect(fitted.gap).toBe(gap);
      expect(fitted.rowHeight + gap).toBeLessThan(GRID_PITCH);
      expect(16 + 9 * (fitted.rowHeight + gap) - gap + 80).toBeLessThanOrEqual(1080);
    }
  });

  it('lets a much taller tab scroll at its normal size', () => {
    expect(fitGridMetrics(normal, { rows: 14, height: 1080 })).toEqual(normal);
  });

  it('ignores an empty tab or an unknown height', () => {
    expect(fitGridMetrics(normal, { rows: 0, height: 1080 })).toEqual(normal);
    expect(fitGridMetrics(normal, { rows: 9, height: undefined })).toEqual(normal);
  });
});

describe('fitGridMetrics with the dock hidden', () => {
  const theme = { gap: 16, rowHeight: 100 };

  it('grows the rows into the dock space without passing the screen', () => {
    for (const rows of [8, 9, 11]) {
      const shown = fitGridMetrics(theme, { rows, height: 1080 });
      const hidden = fitGridMetrics(theme, { rows, height: 1080, dockHidden: true });
      expect(hidden.rowHeight).toBeGreaterThan(shown.rowHeight);
      const bottom = 16 + rows * (hidden.rowHeight + 16) - 16;
      expect(bottom).toBeGreaterThan(1040);
      expect(bottom + hidden.clearance).toBeLessThanOrEqual(1080);
    }
  });

  it('grows a short tab by a quarter at most', () => {
    expect(fitGridMetrics(theme, { rows: 3, height: 1080, dockHidden: true }).rowHeight + 16).toBe(145);
  });

  it('leaves a tab that scrolls alone', () => {
    for (const rows of [12, 14]) {
      expect(fitGridMetrics(theme, { rows, height: 1080, dockHidden: true }))
        .toEqual(fitGridMetrics(theme, { rows, height: 1080 }));
    }
  });
});

describe('fitGridMetrics with the dock drawn over the widgets', () => {
  const theme = { gap: 16, rowHeight: 100 };

  it('uses the full height, the same whether the dock shows or not', () => {
    for (const rows of [3, 8, 12, 14]) {
      const shown = fitGridMetrics(theme, { rows, height: 1080, dockOverlay: true });
      expect(fitGridMetrics(theme, { rows, height: 1080, dockOverlay: true, dockHidden: true })).toEqual(shown);
      if (rows === 8) expect(16 + 8 * (shown.rowHeight + 16) - 16).toBeGreaterThan(1040);
    }
  });

  it('keeps room below a tab that scrolls', () => {
    expect(fitGridMetrics(theme, { rows: 14, height: 1080, dockOverlay: true })).toEqual({ ...theme, clearance: 80 });
  });
});

describe('layoutRows', () => {
  it('is the lowest edge of any widget', () => {
    expect(layoutRows([{ y: 0, h: 5 }, { y: 4, h: 4 }])).toBe(8);
    expect(layoutRows([])).toBe(0);
  });
});
