import { ROW_BUFFER_PX, RowWindowState, rowWindow } from './row-window';

// Rows of 10px in a 100px viewport scrolled to row 1000: rows [1000, 1010) are on screen.
const AT_REST: RowWindowState = {
  scrollTopPx: 10_000,
  viewportPx: 100,
  velocityPxPerMs: 0,
  rowHeightPx: 10,
  totalRows: 2000,
};
const BUFFER_ROWS = ROW_BUFFER_PX / 10;

describe('rowWindow', () => {
  it('mounts the viewport and a buffer on each side at rest', () => {
    expect(rowWindow(AT_REST)).toEqual({ startIndex: 1000 - BUFFER_ROWS, endIndex: 1010 + BUFFER_ROWS });
  });

  it('stretches the buffer ahead of a scroll down with its speed', () => {
    // 0.5 px/ms covers 150px of travel: 15 rows.
    expect(rowWindow({ ...AT_REST, velocityPxPerMs: 0.5 })).toEqual({
      startIndex: 1000 - BUFFER_ROWS,
      endIndex: 1010 + BUFFER_ROWS + 15,
    });
  });

  it('stretches the buffer above for a scroll up', () => {
    expect(rowWindow({ ...AT_REST, velocityPxPerMs: -0.5 })).toEqual({
      startIndex: 1000 - BUFFER_ROWS - 15,
      endIndex: 1010 + BUFFER_ROWS,
    });
  });

  it('caps the stretch at two viewports', () => {
    expect(rowWindow({ ...AT_REST, velocityPxPerMs: 100 })).toEqual({
      startIndex: 1000 - BUFFER_ROWS,
      endIndex: 1010 + BUFFER_ROWS + 20,
    });
  });

  it('clamps to the rows that exist', () => {
    expect(rowWindow({ ...AT_REST, scrollTopPx: 0, totalRows: 30, velocityPxPerMs: -1 })).toEqual({
      startIndex: 0,
      endIndex: 30,
    });
  });
});
