import { HttpClient } from '@angular/common/http';
import { effect, inject, Service, signal } from '@angular/core';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { IndexedDbCacheService } from '@app/services/indexed-db-cache.service';
import { NetworkService } from '@app/services/network.service';
import { MetricsCatalog, parseMetricsCatalog } from '@app/shared/metrics-catalog';
import { catchError, EMPTY, exhaustMap, filter, fromEvent, map, merge, Observable, Subject, timeout, timer } from 'rxjs';

const CATALOG_CACHE_KEY = 'metrics_catalog';
const RESTORE_WAIT_MS = 500;
const CATALOG_REFRESH_INTERVAL_MS = 60_000;
const CATALOG_REQUEST_TIMEOUT_MS = 30_000;

// The one source of everything the app knows about metrics. Whatever reads catalog$$ follows it:
// charts work before the catalog arrives and get their names, units and colors the moment it does.
@Service()
export class MetricsCatalogService {
  private readonly http = inject(HttpClient);
  private readonly indexedDbCache = inject(IndexedDbCacheService);
  private readonly networkService = inject(NetworkService);
  private readonly authService = inject(AuthService);

  private readonly currentCatalog$$ = signal(new MetricsCatalog());
  public readonly catalog$$ = this.currentCatalog$$.asReadonly();

  // The document catalog$$ was made from. The same document again changes nothing on the page.
  private currentText: string | null = null;
  private readonly refreshRequests$ = new Subject<void>();

  private readonly resetOnAuthLossEffect = effect(() => {
    if (this.authService.sessionState$$() !== AuthSessionState.Guest) return;
    this.currentText = null;
    this.currentCatalog$$.set(new MetricsCatalog());
  });

  // Puts the browser copy in place before the page opens, so names, units and colors are there from the
  // first frame. A slow or broken browser storage does not hold the page: the copy is then used later.
  public async restore(): Promise<void> {
    await this.authService.ensureBootstrapped();
    if (this.currentText !== null) return;
    const restored = this.indexedDbCache
      .get<string>(CATALOG_CACHE_KEY)
      .then((text) => {
        // The server may have answered first, and its catalog is never older than the copy.
        if (text !== null && this.currentText === null) this.accept(text);
      })
      .catch(() => undefined);
    await Promise.race([restored, new Promise((resolve) => setTimeout(resolve, RESTORE_WAIT_MS))]);
  }

  // Works while someone is subscribed, which is while the metrics page is open. A failed request changes
  // nothing and is repeated on the next occasion: a minute later, on reconnect, on return to the tab.
  public keepFresh(): Observable<void> {
    return merge(
      timer(0, CATALOG_REFRESH_INTERVAL_MS),
      this.networkService.connected$,
      fromEvent(document, 'visibilitychange'),
      this.refreshRequests$,
    ).pipe(
      filter(() => document.visibilityState !== 'hidden'),
      exhaustMap(() => this.load()),
    );
  }

  public refresh(): void {
    this.refreshRequests$.next();
  }

  // The answer has an ETag and "no-cache", so the browser itself asks the server whether its stored answer
  // is still current, and an unchanged catalog is not sent again.
  private load(): Observable<void> {
    return this.http.get('/api/metrics/catalog', { responseType: 'text' }).pipe(
      // exhaustMap waits for this request: one that hangs must not stop all the later ones.
      timeout(CATALOG_REQUEST_TIMEOUT_MS),
      map((text) => {
        if (this.accept(text)) void this.indexedDbCache.set(CATALOG_CACHE_KEY, text);
      }),
      catchError(() => EMPTY),
    );
  }

  // Throws on a document that is not a catalog, and the current catalog stays.
  private accept(text: string): boolean {
    if (text === this.currentText || !this.authService.isAuthenticated$$()) return false;
    this.currentCatalog$$.set(parseMetricsCatalog(text));
    this.currentText = text;
    return true;
  }
}
