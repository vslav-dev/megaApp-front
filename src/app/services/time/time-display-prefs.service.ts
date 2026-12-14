import { Service, WritableSignal } from '@angular/core';
import { persistedSignal } from '@app/services/settings/persisted-signal';

const ROW_HEIGHT_STORAGE_KEY = 'time_row_height_px';
const SETTINGS_COLLAPSED_STORAGE_KEY = 'time_settings_collapsed';
const SNAP_MINUTES_STORAGE_KEY = 'time_snap_minutes';
const BOTTOM_GAP_ROWS_STORAGE_KEY = 'time_bottom_gap_rows';

const DEFAULT_ROW_HEIGHT_PX = 28;
const DEFAULT_SNAP_MINUTES = 15;
// About a quarter of a laptop screen at the default row height.
const DEFAULT_BOTTOM_GAP_ROWS = 8;

export const MIN_LANE_HEIGHT_PX = 16;
export const MAX_LANE_HEIGHT_PX = 48;
export const MAX_BOTTOM_GAP_ROWS = 20;

@Service()
export class TimeDisplayPrefsService {
  public readonly rowHeightPx$$: WritableSignal<number> = persistedSignal(
    ROW_HEIGHT_STORAGE_KEY,
    DEFAULT_ROW_HEIGHT_PX,
  );

  public readonly settingsCollapsed$$: WritableSignal<boolean> = persistedSignal(SETTINGS_COLLAPSED_STORAGE_KEY, false);

  public readonly snapMinutes$$: WritableSignal<number> = persistedSignal(
    SNAP_MINUTES_STORAGE_KEY,
    DEFAULT_SNAP_MINUTES,
  );

  // Empty space under the last day, in rows: the board opens scrolled to the bottom, and this lifts
  // the newest days off the screen's bottom edge.
  public readonly bottomGapRows$$: WritableSignal<number> = persistedSignal(
    BOTTOM_GAP_ROWS_STORAGE_KEY,
    DEFAULT_BOTTOM_GAP_ROWS,
  );

  public setSettingsCollapsed(value: boolean): void {
    this.settingsCollapsed$$.set(value);
  }

  public setSnapMinutes(value: number): void {
    this.snapMinutes$$.set(value);
  }

  public setRowHeightPx(value: number): void {
    this.rowHeightPx$$.set(this.clampHeight(value));
  }

  public setBottomGapRows(value: number): void {
    this.bottomGapRows$$.set(Math.min(MAX_BOTTOM_GAP_ROWS, Math.max(0, Math.round(value))));
  }

  private clampHeight(value: number): number {
    return Math.min(MAX_LANE_HEIGHT_PX, Math.max(MIN_LANE_HEIGHT_PX, Math.round(value)));
  }
}
