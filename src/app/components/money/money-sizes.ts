import { computed, inject, Signal } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';
import { CssUnitOrRawValue, CssUnitValue, resolveCssUnitOrRawValue } from '@ui-kit/types';

// Sizes of the money lists. A finger needs bigger targets and a phone screen bigger text than a
// mouse pointer on a desktop, so on a touch screen everything goes a notch up.

export interface IconButtonSize {
  padding: CssUnitOrRawValue;
  size: CssUnitOrRawValue;
}

// Edit/delete buttons: 40px square buttons with 24px icons on a touch screen.
const MOUSE_ICON_BUTTON: IconButtonSize = { padding: 1, size: 5 };
const TOUCH_ICON_BUTTON: IconButtonSize = { padding: 2, size: 6 };

// The same buttons in a transaction row: on a mouse they shrink to fit the dense 32px row.
const MOUSE_ROW_ACTION_BUTTON: IconButtonSize = { padding: 1, size: 4 };

export function injectIconButtonSize(): Signal<IconButtonSize> {
  const deviceInfoService = inject(DeviceInfoService);
  return computed(() => (deviceInfoService.isTouch$$() ? TOUCH_ICON_BUTTON : MOUSE_ICON_BUTTON));
}

export function injectRowActionButtonSize(): Signal<IconButtonSize> {
  const deviceInfoService = inject(DeviceInfoService);
  return computed(() => (deviceInfoService.isTouch$$() ? TOUCH_ICON_BUTTON : MOUSE_ROW_ACTION_BUTTON));
}

// Transaction rows (touched to swipe): their text and the small account icons and bank logos leading them.
export interface RowScale {
  isLargeText: boolean;
  iconSize: CssUnitValue;
  // The same size as a CSS length, for the bank logo images.
  logoSize: string;
}

const MOUSE_ROW_SCALE: RowScale = { isLargeText: false, iconSize: 4, logoSize: resolveCssUnitOrRawValue(4) };
const TOUCH_ROW_SCALE: RowScale = { isLargeText: true, iconSize: 5, logoSize: resolveCssUnitOrRawValue(5) };

export function injectRowScale(): Signal<RowScale> {
  const deviceInfoService = inject(DeviceInfoService);
  return computed(() => (deviceInfoService.isTouch$$() ? TOUCH_ROW_SCALE : MOUSE_ROW_SCALE));
}
