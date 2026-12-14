// Which day-rows of the board mount: the viewport plus buffers. The browser scrolls on its own
// thread: each frame it shows the new position with the rows rendered for an earlier one. So the
// buffer ahead of a scroll grows with its speed, to hold the rows the next frames will show,
// whether the scroll is a fling or the scrollbar thumb dragged.

// Rows kept on each side at rest.
export const ROW_BUFFER_PX = 800;
// The buffer ahead of a scroll covers this much of its travel.
const LOOKAHEAD_MS = 300;
// The buffer ahead stops growing at this many viewports: rendering it is a single frame's work.
const MAX_LOOKAHEAD_VIEWPORTS = 2;

export interface RowRange {
  startIndex: number;
  endIndex: number;
}

export interface RowWindowState {
  scrollTopPx: number;
  viewportPx: number;
  // Signed: negative while scrolling up.
  velocityPxPerMs: number;
  rowHeightPx: number;
  totalRows: number;
}

export function rowWindow(state: RowWindowState): RowRange {
  const { scrollTopPx, viewportPx, velocityPxPerMs, rowHeightPx, totalRows } = state;
  const lookaheadPx = Math.min(Math.abs(velocityPxPerMs) * LOOKAHEAD_MS, MAX_LOOKAHEAD_VIEWPORTS * viewportPx);
  const bufferBeforePx = ROW_BUFFER_PX + (velocityPxPerMs < 0 ? lookaheadPx : 0);
  const bufferAfterPx = ROW_BUFFER_PX + (velocityPxPerMs > 0 ? lookaheadPx : 0);
  return {
    startIndex: Math.max(0, Math.floor((scrollTopPx - bufferBeforePx) / rowHeightPx)),
    endIndex: Math.min(totalRows, Math.ceil((scrollTopPx + viewportPx + bufferAfterPx) / rowHeightPx)),
  };
}

export function sameRowRange(a: RowRange, b: RowRange): boolean {
  return a.startIndex === b.startIndex && a.endIndex === b.endIndex;
}
