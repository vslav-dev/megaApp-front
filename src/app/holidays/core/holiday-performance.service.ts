import { inject, Service } from '@angular/core';
import { HolidayService } from '@app/holidays/core/holiday.service';
import { TelemetryService } from '@app/services/telemetry.service';

const SAMPLE_MS = 5000;
// The app itself is still starting and loading its data: slow frames of that time say nothing about the decorations.
const WARM_UP_MS = 5000;
// Below 20 frames a second the motion looks broken. A phone saving its battery draws 30 and is fine.
const SLOW_FRAME_MS = 50;
const SLOW_TIME_SHARE = 0.1;

// Tells the telemetry how smoothly the decorations run on this device: the general stall events start from
// 200 ms and miss a phone that is just slow. One page load sends the first sample, whatever it is, and later
// the first slow one.
@Service()
export class HolidayPerformanceService {
  private readonly holidayService = inject(HolidayService);
  private readonly telemetryService = inject(TelemetryService);

  private warmUpLeftMs = WARM_UP_MS;
  private sample = { frames: 0, totalMs: 0, slowMs: 0, drawMs: 0 };
  private readonly reportedVerdicts = new Set<boolean>();

  // intervalMs: since the previous frame. drawMs: the decorations' own part of it.
  public addFrame(intervalMs: number, drawMs: number): void {
    if (this.warmUpLeftMs > 0) {
      this.warmUpLeftMs -= intervalMs;
      return;
    }

    this.sample.frames++;
    this.sample.totalMs += intervalMs;
    this.sample.drawMs += drawMs;
    if (intervalMs > SLOW_FRAME_MS) this.sample.slowMs += intervalMs;
    if (this.sample.totalMs >= SAMPLE_MS) this.finishSample();
  }

  private finishSample(): void {
    const { frames, totalMs, slowMs, drawMs } = this.sample;
    this.sample = { frames: 0, totalMs: 0, slowMs: 0, drawMs: 0 };

    const isSlow = slowMs / totalMs >= SLOW_TIME_SHARE;
    if (this.reportedVerdicts.has(isSlow) || this.reportedVerdicts.has(true)) return;
    this.reportedVerdicts.add(isSlow);

    this.telemetryService.record('holiday.smoothness', totalMs / frames, {
      holiday: this.holidayService.seasonHoliday$$()?.id ?? '',
      isSlow,
      fps: Math.round((frames * 1000) / totalMs),
      drawMs: Math.round(drawMs / frames),
    });
  }
}
