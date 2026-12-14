import { TestBed } from '@angular/core/testing';
import { localToday } from './local-today';

describe('localToday', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('switches to the next day exactly at local midnight', () => {
    vi.setSystemTime(new Date(2026, 11, 14, 23, 59, 30));
    const today$$ = TestBed.runInInjectionContext(() => localToday());
    expect(today$$()).toBe('2026-12-14');

    vi.advanceTimersByTime(29_999);
    expect(today$$()).toBe('2026-12-14');

    vi.advanceTimersByTime(1);
    expect(today$$()).toBe('2026-12-15');

    vi.advanceTimersByTime(24 * 60 * 60 * 1000);
    expect(today$$()).toBe('2026-12-16');
  });

  it('re-reads the day when the page becomes visible again', () => {
    vi.setSystemTime(new Date(2026, 11, 14, 12, 0));
    const today$$ = TestBed.runInInjectionContext(() => localToday());

    // A sleeping computer stalls timers: the clock moves on without them.
    vi.setSystemTime(new Date(2026, 11, 16, 9, 0));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(today$$()).toBe('2026-12-16');
  });
});
