import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { TelemetryService } from '@app/services/telemetry.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import {
  MAX_BOTTOM_GAP_ROWS,
  MAX_LANE_HEIGHT_PX,
  MIN_LANE_HEIGHT_PX,
  TimeDisplayPrefsService,
} from '@app/services/time/time-display-prefs.service';
import { TimeEntriesService } from '@app/services/time/time-entries.service';
import { TimeScreenView } from '@app/shared/time-types';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCard } from '@ui-kit/components/v-card/v-card';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { VSlider } from '@ui-kit/components/v-slider/v-slider';
import { VToggle, VToggleItem } from '@ui-kit/components/v-toggle/v-toggle';
import { ActivitiesList } from './activities-list/activities-list';
import { TimelineBoard } from './timeline-board/timeline-board';
import { ActivityLegend } from './activity-legend/activity-legend';

@Component({
  selector: 'time-screen',
  templateUrl: './time-screen.html',
  styleUrl: './time-screen.scss',
  imports: [ActivitiesList, ActivityLegend, TimelineBoard, VButton, VCard, VIcon, VSlider, VToggle],
})
export class TimeScreen implements OnInit {
  protected readonly TimeScreenView = TimeScreenView;
  protected readonly IconName = IconName;

  protected readonly timeDisplayPrefsService = inject(TimeDisplayPrefsService);

  private readonly i18nService = inject(I18nService);
  protected readonly t$$ = this.i18nService.t$$;

  private readonly timeEntriesService = inject(TimeEntriesService);
  private readonly timeCatalogueService = inject(TimeCatalogueService);
  private readonly telemetry = inject(TelemetryService);
  private readonly screenStartedAt = performance.now();
  private screenReadyRecorded = false;

  private readonly screenReadyEffect$$ = effect(() => {
    if (!this.timeEntriesService.isLoaded$$() || this.screenReadyRecorded) return;
    this.screenReadyRecorded = true;
    void this.telemetry.recordAfterPaint('time.screen_ready', this.screenStartedAt, {
      entries: this.timeEntriesService.entries$$().length,
    });
  });

  protected readonly minLaneHeightPx = MIN_LANE_HEIGHT_PX;
  protected readonly maxLaneHeightPx = MAX_LANE_HEIGHT_PX;
  protected readonly maxBottomGapRows = MAX_BOTTOM_GAP_ROWS;

  protected readonly activeView$$ = signal<TimeScreenView>(TimeScreenView.Entry);

  protected readonly snapToggleItems: VToggleItem[] = [
    { id: '1', label: '1' },
    { id: '15', label: '15' },
    { id: '30', label: '30' },
    { id: '60', label: '60' },
  ];

  protected readonly bottomGapLabel$$ = computed(() => {
    const rows = this.timeDisplayPrefsService.bottomGapRows$$();
    return `${rows} ${this.i18nService.plural(rows, this.t$$().plurals.row)}`;
  });

  protected readonly snapToggleValue$$ = computed(() => [String(this.timeDisplayPrefsService.snapMinutes$$())]);

  public ngOnInit(): void {
    this.timeCatalogueService.loadData();
    void this.timeEntriesService.loadData();
  }

  protected setView(view: TimeScreenView): void {
    this.activeView$$.set(view);
  }

  protected toggleSettingsCollapsed(): void {
    this.timeDisplayPrefsService.setSettingsCollapsed(!this.timeDisplayPrefsService.settingsCollapsed$$());
  }

  protected onSnapChange(value: string[]): void {
    const raw = value[0];
    if (raw === undefined) return;
    this.timeDisplayPrefsService.setSnapMinutes(Number(raw));
  }
}
