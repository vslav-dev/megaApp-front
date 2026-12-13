import { inject, Service, signal, WritableSignal } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';
import { FoodDiaryService } from '@app/services/food/food-diary.service';

export const FoodScreenMobileTab = {
  Diary: 'diary',
  Stats: 'stats',
} as const;

export type FoodScreenMobileTab = (typeof FoodScreenMobileTab)[keyof typeof FoodScreenMobileTab];

// The food screen's FABs in the shared bottom-right stack, above the navigation hamburger (layer 0).
export const FoodFabLayer = {
  ModeToggle: 1,
  AddFood: 2,
} as const;

// Scoped to FoodScreen (provided there, not root) — the shared hub between food-screen and its
// descendants that need to read or drive the current mode: food-diary/food-stats-accordion (which of
// the two to render) and food-mode-toggle-fab (the always-mounted button that switches between them).
@Service({ autoProvided: false })
export class FoodScreenModeService {
  private readonly foodDiaryService = inject(FoodDiaryService);
  private readonly deviceInfoService = inject(DeviceInfoService);

  public readonly mobileTab$$: WritableSignal<FoodScreenMobileTab> = signal(FoodScreenMobileTab.Diary);

  // Jumps the diary to a date, same as picking it in the calendar. In the compact
  // layout, diary and stats are two tabs of the same screen — also switch to the diary tab so the
  // jump is actually visible instead of landing behind the stats tab.
  public showDiaryDay(dateIso: string): void {
    this.foodDiaryService.selectedDayIso$$.set(dateIso);
    if (this.deviceInfoService.isCompact$$()) this.mobileTab$$.set(FoodScreenMobileTab.Diary);
  }

  public toggleMobileTab(): void {
    this.mobileTab$$.update((tab) =>
      tab === FoodScreenMobileTab.Diary ? FoodScreenMobileTab.Stats : FoodScreenMobileTab.Diary,
    );
  }
}
