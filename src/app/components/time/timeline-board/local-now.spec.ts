import { TestBed } from '@angular/core/testing';
import { localNow } from './local-now';

describe('localNow', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const hhmm = (date: Date): string => `${date.getHours()}:${date.getMinutes()}`;

  it('ticks exactly at the start of every minute, across midnight too', () => {
    vi.setSystemTime(new Date(2026, 11, 14, 23, 58, 30));
    const now$$ = TestBed.runInInjectionContext(() => localNow());
    expect(hhmm(now$$())).toBe('23:58');

    vi.advanceTimersByTime(29_999);
    expect(hhmm(now$$())).toBe('23:58');

    vi.advanceTimersByTime(1);
    expect(hhmm(now$$())).toBe('23:59');

    vi.advanceTimersByTime(60_000);
    expect(hhmm(now$$())).toBe('0:0');
    expect(now$$().getDate()).toBe(15);
  });

  it('re-reads the time when the page becomes visible again', () => {
    vi.setSystemTime(new Date(2026, 11, 14, 12, 0));
    const now$$ = TestBed.runInInjectionContext(() => localNow());

    // A sleeping computer stalls timers: the clock moves on without them.
    vi.setSystemTime(new Date(2026, 11, 16, 9, 30));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(now$$()).toEqual(new Date(2026, 11, 16, 9, 30));
  });
});
