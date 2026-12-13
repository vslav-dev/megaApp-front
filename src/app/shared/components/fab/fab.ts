import { Component, computed, inject, input, output } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';

// Floating action buttons stack in one column at the bottom-right corner of the compact layout.
// Layer 0 is the navigation hamburger; a screen's own buttons take layers 1, 2, ... above it.
export const FAB_NAVIGATION_LAYER = 0;

const FAB_EDGE_OFFSET_PX = 16;
// One FAB's footprint: button size plus the gap to the next one.
const FAB_CLEARANCE_PX = 72;

// Right inset for a row of FABs placed beside the stack, so the row clears the stack's column.
export const FAB_STACK_ROW_RIGHT_INSET_PX = FAB_EDGE_OFFSET_PX + FAB_CLEARANCE_PX;

export const FabTone = {
  Default: 'default',
  Primary: 'primary',
  Danger: 'danger',
} as const;

export type FabTone = (typeof FabTone)[keyof typeof FabTone];

@Component({
  selector: 'fab',
  templateUrl: './fab.html',
  host: {
    class: 'fixed right-0 mr-4',
    '[style.bottom.px]': 'bottomPx$$()',
    // The navigation FAB stays clickable above its own slide-out menu (z-40); screen FABs sit below it.
    '[style.z-index]': 'layerInput() === navigationLayer ? 50 : 20',
    // The keyboard pushes the viewport up: FABs slide away instead of floating over it.
    '[class.fab-slide-hidden]': 'deviceInfoService.shouldHideFabButtons$$()',
    '[class.fab-slide-visible]': '!deviceInfoService.shouldHideFabButtons$$()',
  },
  imports: [VButton, VIcon],
})
export class Fab {
  public readonly layerInput = input.required<number>();
  public readonly iconInput = input.required<IconName>();
  public readonly toneInput = input<FabTone>(FabTone.Default);

  public readonly clickOutput = output<void>();

  protected readonly deviceInfoService = inject(DeviceInfoService);
  protected readonly FabTone = FabTone;
  protected readonly navigationLayer = FAB_NAVIGATION_LAYER;

  protected readonly bottomPx$$ = computed(() => FAB_EDGE_OFFSET_PX + this.layerInput() * FAB_CLEARANCE_PX);
}
