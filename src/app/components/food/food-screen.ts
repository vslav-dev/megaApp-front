import { Component, computed, inject, OnInit, Signal } from '@angular/core';
import { CameraPreview } from '@app/components/food/diary/camera-preview/camera-preview';
import { CatalogueEntryEditForm } from '@app/components/food/diary/catalogue-entry-edit-form/catalogue-entry-edit-form';
import { DiaryEntryAddForm } from '@app/components/food/diary/diary-entry-add-form/diary-entry-add-form';
import { FoodDiary } from '@app/components/food/diary/food-diary';
import { FoodSearch } from '@app/components/food/diary/food-search/food-search';
import { FoodStatsAccordion } from '@app/components/food/stats/food-stats-accordion/food-stats-accordion';
import { FoodStatsColumns } from '@app/components/food/stats/food-stats-columns/food-stats-columns';
import { DeviceInfoService } from '@app/services/device-info.service';
import { FoodAddModalService, ModalState } from '@app/services/food/food-add-modal.service';
import { FoodCatalogueService } from '@app/services/food/food-catalogue.service';
import { syncProductHistoryWithUrl } from '@app/services/food/food-product-history-url';
import { FoodFabLayer, FoodScreenMobileTab, FoodScreenModeService } from '@app/services/food/food-screen-mode.service';
import { FoodSyncCoordinatorService } from '@app/services/food/food-sync-coordinator.service';
import { TelemetryService } from '@app/services/telemetry.service';
import { Fab } from '@app/shared/components/fab/fab';
import { IconName } from '@ui-kit/components/v-icon/v-icon';
import { VModal } from '@ui-kit/components/v-modal/v-modal';

@Component({
  selector: 'food-screen',
  templateUrl: './food-screen.html',
  imports: [
    FoodDiary,
    FoodStatsAccordion,
    FoodStatsColumns,
    Fab,
    VModal,
    FoodSearch,
    CameraPreview,
    DiaryEntryAddForm,
    CatalogueEntryEditForm,
  ],
  providers: [FoodScreenModeService],
  host: {
    class: 'mt-2 px-2 w-full items-stretch gap-3',
    '[class.flex]': 'totalColumnCount$$() === 1',
    '[class.flex-col]': 'totalColumnCount$$() === 1',
    '[class.grid]': 'totalColumnCount$$() >= 2',
    '[style.grid-template-columns]': 'gridTemplateColumns$$()',
  },
})
export class FoodScreen implements OnInit {
  private readonly foodSyncCoordinatorService = inject(FoodSyncCoordinatorService);
  protected readonly deviceInfoService = inject(DeviceInfoService);
  private readonly telemetry = inject(TelemetryService);
  private readonly foodCatalogueService = inject(FoodCatalogueService);
  protected readonly foodScreenModeService = inject(FoodScreenModeService);
  protected readonly foodAddModalService = inject(FoodAddModalService);
  protected readonly Tab = FoodScreenMobileTab;
  protected readonly ModalState = ModalState;
  protected readonly FoodFabLayer = FoodFabLayer;

  // Shows the tab you'd switch TO, mirroring how the hamburger's Menu/Close icon works.
  protected readonly modeToggleIcon$$: Signal<IconName> = computed(() =>
    this.foodScreenModeService.mobileTab$$() === FoodScreenMobileTab.Diary ? IconName.Analytics : IconName.Dining,
  );

  // Total columns on screen, diary included — 1 (the compact layout) means only the diary fits
  // (stats go into the accordion behind the mode toggle), 2+ means diary plus
  // (totalColumnCount - 1) stats columns beside it.
  protected readonly totalColumnCount$$: Signal<number> = this.deviceInfoService.screenColumnCount$$;

  protected readonly statsColumnCount$$: Signal<number> = computed(() => this.totalColumnCount$$() - 1);

  // With exactly 2 total columns, diary trails (2nd/last) so stats sit left of it. With 3+ columns
  // there's room for stats on both sides, so diary sits in the 2nd column, centered between them.
  protected readonly diaryColumnIndex$$: Signal<number> = computed(() =>
    this.totalColumnCount$$() >= 3 ? 2 : this.totalColumnCount$$(),
  );

  // Grid column (1-based) for each of the statsColumnCount stats columns, in order — every grid
  // column except the diary's.
  protected readonly statsGridColumns$$: Signal<number[]> = computed(() => {
    const total = this.totalColumnCount$$();
    const diaryColumn = this.diaryColumnIndex$$();
    const columns: number[] = [];
    for (let column = 1; column <= total; column++) {
      if (column !== diaryColumn) columns.push(column);
    }
    return columns;
  });

  // Columns sized as equal fractions of the container, so each lands close to the shared target
  // width without ever being pinned to a fixed pixel width.
  protected readonly gridTemplateColumns$$: Signal<string> = computed(
    () => `repeat(${this.totalColumnCount$$()}, minmax(0, 1fr))`,
  );

  public constructor() {
    syncProductHistoryWithUrl();
  }

  public ngOnInit(): void {
    const startedAt = performance.now();
    void this.foodSyncCoordinatorService.loadInitialFoodData().then(() =>
      this.telemetry.recordAfterPaint('food.screen_ready', startedAt, {
        columns: this.totalColumnCount$$(),
      }),
    );
  }

  protected closeAddFoodModal(): void {
    this.foodAddModalService.closeModal();
    this.foodCatalogueService.clearSearch();
  }
}
