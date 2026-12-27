/**
 * Canvas color tokens — single source of truth for all canvas drawing colors.
 *
 * Light-mode defaults match the CSS custom properties in styles.scss.
 * At runtime, use `getCanvasColor()` to read the current theme's value,
 * which falls back to these defaults when the DOM is unavailable (SSR).
 */

// ─── Light-mode defaults (match --axl-* CSS tokens) ──────────────

export const CANVAS_COLORS = {
  /** Canvas background */
  background: '#ffffff',

  /** Default node fill */
  node: '#2196f3',

  /** Selected node fill */
  nodeSelected: '#ff9800',

  /** Start node fill (Dijkstra) */
  nodeStart: '#4caf50',

  /** End node fill (Dijkstra) */
  nodeEnd: '#f44336',

  /** Default edge/connection stroke */
  edge: '#666666',

  /** Minimum-path edge stroke (Dijkstra) */
  edgeMin: '#00ff00',

  /** Maximum-path edge stroke (Dijkstra) */
  edgeMax: '#ff0000',

  /** Canvas text */
  text: '#000000',

  /** Critical/highlighted node (Johnson) */
  critical: '#ff4081',

  /** Hover state */
  hover: '#ff9800',

  /** Kruskal MST highlight */
  mstHighlight: '#add8e6',

  /** Tree node gradient start (Arboles) */
  treeNodeStart: '#4dabf7',

  /** Tree node gradient end (Arboles) */
  treeNodeEnd: '#1c7ed6',

  /** Tree edge stroke (Arboles) */
  treeEdge: '#1864ab',

  /** Tree background gradient start */
  treeBgStart: '#f5f7fa',

  /** Tree background gradient end */
  treeBgEnd: '#e4e9f0',

  /** Tree node text stroke */
  treeTextStroke: '#6c7583',

  /** Johnson regular node */
  johnsonRegular: '#2196f3',

  /** Johnson critical path text */
  johnsonCriticalText: '#4caf50',
} as const;

export type CanvasColorKey = keyof typeof CANVAS_COLORS;

/**
 * Read a canvas color from CSS custom properties (respects dark mode),
 * falling back to the light-mode default.
 *
 * Falls back to the static default when `document` is unavailable (SSR).
 */
export function getCanvasColor(key: CanvasColorKey): string {
  if (typeof document === 'undefined') {
    return CANVAS_COLORS[key];
  }

  const cssVarMap: Partial<Record<CanvasColorKey, string>> = {
    background: '--axl-canvas-bg',
    node: '--axl-accent',
    text: '--axl-text-primary',
    edge: '--axl-text-secondary',
  };

  const cssVar = cssVarMap[key];
  if (cssVar) {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(cssVar)
      .trim();
    if (value) return value;
  }

  return CANVAS_COLORS[key];
}

/**
 * Convenience: get the full palette resolved against the current theme.
 * Call once at render time; cache the result for the duration of a draw pass.
 */
export function getCanvasPalette(): Record<CanvasColorKey, string> {
  const keys = Object.keys(CANVAS_COLORS) as CanvasColorKey[];
  const palette = {} as Record<CanvasColorKey, string>;
  for (const key of keys) {
    palette[key] = getCanvasColor(key);
  }
  return palette;
}
