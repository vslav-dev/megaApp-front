import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TelemetryService } from '@app/services/telemetry.service';
import { HolidayPerformanceService } from './holiday-performance.service';
import { HolidayService } from './holiday.service';

function setup({ isWarm = true } = {}) {
  const record = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: HolidayService, useValue: { seasonHoliday$$: signal({ id: 'autumn' }) } },
      { provide: TelemetryService, useValue: { record } },
    ],
  });
  const service = TestBed.inject(HolidayPerformanceService);
  const run = (seconds: number, intervalMs: number, drawMs = 2): void => {
    for (let time = 0; time < seconds * 1000; time += intervalMs) service.addFrame(intervalMs, drawMs);
  };
  if (isWarm) run(5, 20);
  return { record, run };
}

describe('HolidayPerformanceService', () => {
  it('reports the first sample of a fast device once', () => {
    const { record, run } = setup();
    run(4, 20);
    expect(record).not.toHaveBeenCalled();
    run(60, 20);
    expect(record).toHaveBeenCalledExactlyOnceWith('holiday.smoothness', 20, {
      holiday: 'autumn',
      isSlow: false,
      fps: 50,
      drawMs: 2,
    });
  });

  it('does not take the start of the app for a slow device', () => {
    const { record, run } = setup({ isWarm: false });
    run(5, 100);
    run(20, 20);
    expect(record).toHaveBeenCalledExactlyOnceWith(
      'holiday.smoothness',
      20,
      expect.objectContaining({ isSlow: false }),
    );
  });

  it('reports a slow device once', () => {
    const { record, run } = setup();
    run(60, 80, 70);
    expect(record).toHaveBeenCalledExactlyOnceWith(
      'holiday.smoothness',
      80,
      expect.objectContaining({ isSlow: true, fps: 13, drawMs: 70 }),
    );
  });

  it('reports a device that becomes slow later', () => {
    const { record, run } = setup();
    run(20, 20);
    run(20, 100);
    expect(record.mock.calls.map(([, , attributes]) => (attributes as { isSlow: boolean }).isSlow)).toEqual([
      false,
      true,
    ]);
  });

  it('does not take the 30 frames of a battery saver or a single stall for a slow device', () => {
    const { record, run } = setup();
    run(4, 33);
    run(0.1, 200);
    run(20, 33);
    expect(record).toHaveBeenCalledExactlyOnceWith(
      'holiday.smoothness',
      expect.any(Number),
      expect.objectContaining({ isSlow: false }),
    );
  });
});
