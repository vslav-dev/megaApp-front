import { DestroyRef, inject, Signal, signal } from '@angular/core';
import { dateToIsoNoTimeNoTZ } from '@app/shared/utils';

// Today's local calendar day ('YYYY-MM-DD'), switching exactly at local midnight — not at the 4 AM
// day boundary the rest of the app uses: the board's rows are calendar days.
// A timer fires at the next midnight. Timers stall while the computer sleeps, so the day is also
// re-read whenever the page becomes visible again.
export function localToday(): Signal<string> {
  const today$$ = signal(dateToIsoNoTimeNoTZ(new Date()));
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const refresh = (): void => {
    today$$.set(dateToIsoNoTimeNoTZ(new Date()));
    clearTimeout(timerId);
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timerId = setTimeout(refresh, nextMidnight.getTime() - now.getTime());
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
  return today$$.asReadonly();
}
