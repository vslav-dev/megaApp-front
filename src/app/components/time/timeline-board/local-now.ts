import { DestroyRef, inject, Signal, signal } from '@angular/core';

// The local time, to the minute: it changes exactly at the start of every minute — midnight
// included, so the calendar day read from it switches then too.
// Timers stall while the computer sleeps, so the time is also re-read whenever the page becomes
// visible again.
export function localNow(): Signal<Date> {
  const now$$ = signal(new Date());
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const refresh = (): void => {
    const now = new Date();
    now$$.set(now);
    clearTimeout(timerId);
    const nextMinute = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes() + 1);
    timerId = setTimeout(refresh, nextMinute.getTime() - now.getTime());
  };
  const onVisibilityChange = (): void => {
    if (document.visibilityState === 'visible') refresh();
  };

  refresh();
  document.addEventListener('visibilitychange', onVisibilityChange);
  inject(DestroyRef).onDestroy(() => {
    clearTimeout(timerId);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  });
  return now$$.asReadonly();
}
