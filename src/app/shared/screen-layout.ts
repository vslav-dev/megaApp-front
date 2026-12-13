import { fitColumnsToWidth } from '@app/shared/utils';

// Every multi-column screen lays its columns out with the same target width, so the point where only
// one column fits — the compact layout — is one breakpoint for the whole app, not one per screen.
const SCREEN_COLUMN_TARGET_WIDTH_PX = 400;
export const SCREEN_COLUMN_GAP_PX = 8;
// Screen hosts have `px-2` (16px total horizontal padding).
const SCREEN_HORIZONTAL_PADDING_PX = 16;

// Android's own phone/tablet line: a smallest screen width below 600dp is a phone. The short side
// doesn't change when the phone is rotated, so a phone stays a phone in landscape.
const PHONE_MAX_SHORT_SIDE_PX = 600;

// Columns that fit the window. Measured against the window, not a screen's own container: the
// sidebar's visibility depends on this count, and the sidebar itself narrows the container.
export function screenColumnCount(windowWidthPx: number): number {
  return fitColumnsToWidth(
    windowWidthPx - SCREEN_HORIZONTAL_PADDING_PX,
    SCREEN_COLUMN_TARGET_WIDTH_PX,
    SCREEN_COLUMN_GAP_PX,
  );
}

// A finger as the primary input keeps laptops with a large display scale (small screen in CSS px)
// out of the phone class.
export function isPhoneScreen(screenWidthPx: number, screenHeightPx: number, isCoarsePointer: boolean): boolean {
  return isCoarsePointer && Math.min(screenWidthPx, screenHeightPx) < PHONE_MAX_SHORT_SIDE_PX;
}
