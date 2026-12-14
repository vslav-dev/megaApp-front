import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, effect, inject, Service, Signal, signal, WritableSignal } from '@angular/core';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import { NotificationService, NotificationText } from '@app/services/notification.service';
import { ApiErrorCode } from '@app/services/sync-engine.service';
import { TelemetryService } from '@app/services/telemetry.service';
import { TimeActivity, TimeActivityInput, TimeCatalog, TimeVariant, TimeVariantInput } from '@app/shared/time-types';
import { firstValueFrom, Observable } from 'rxjs';

interface DataResponse<T> {
  success: boolean;
  data: T;
}

type CreateResponse = DataResponse<{ id: number }>;
type CreateActivityResponse = DataResponse<{ id: number; variantId: number }>;

interface MutationMessages {
  success: NotificationText;
  error: NotificationText;
}

const CATALOGUE_STORAGE_KEY = 'time_catalogue';

@Service()
export class TimeCatalogueService {
  private readonly http = inject(HttpClient);
  private readonly localStorageService = inject(LocalStorageService);
  private readonly notificationService = inject(NotificationService);
  private readonly authService = inject(AuthService);
  private readonly telemetry = inject(TelemetryService);

  public readonly activities$$: WritableSignal<TimeActivity[]> = signal([]);
  public readonly variants$$: WritableSignal<TimeVariant[]> = signal([]);

  public readonly activityById$$: Signal<Map<number, TimeActivity>> = computed(
    () => new Map(this.activities$$().map((activity) => [activity.id, activity])),
  );
  public readonly variantById$$: Signal<Map<number, TimeVariant>> = computed(
    () => new Map(this.variants$$().map((variant) => [variant.id, variant])),
  );
  // Archived variants included: the catalog editor lists them too.
  public readonly variantsByActivityId$$: Signal<Map<number, TimeVariant[]>> = computed(() => {
    const index = new Map<number, TimeVariant[]>();
    for (const variant of this.variants$$()) {
      const list = index.get(variant.activityId);
      if (list) {
        list.push(variant);
      } else {
        index.set(variant.activityId, [variant]);
      }
    }
    return index;
  });
  public readonly backgroundVariants$$: Signal<TimeVariant[]> = computed(() =>
    this.variants$$().filter((variant) => variant.isBackground && !variant.isArchived),
  );

  private readonly resetOnAuthLossEffect$$ = effect(() => {
    if (this.authService.sessionState$$() === AuthSessionState.Guest) {
      this.reset();
    }
  });

  public reset(): void {
    this.activities$$.set([]);
    this.variants$$.set([]);
  }

  //                                                            ~~~ BOOTSTRAP ~~~

  // Called on every entry to the screen: shows the cached catalogue at once, then refreshes it.
  public loadData(): void {
    const cached = this.localStorageService.getUserScoped<TimeCatalog>(CATALOGUE_STORAGE_KEY);
    if (cached) {
      this.telemetry.measure(
        'time.catalogue_apply',
        () => this.applyCatalog(cached),
        () => ({ source: 'cache', activities: cached.activities.length }),
      );
    }

    void this.fetchCatalog();
  }

  private async fetchCatalog(): Promise<void> {
    const startedAt = performance.now();
    try {
      const response = await firstValueFrom(this.http.get<DataResponse<TimeCatalog>>('/api/time/catalog'));
      this.applyCatalog(response.data);
      this.writeCache();
      void this.telemetry.recordAfterPaint('time.catalogue_apply', startedAt, {
        source: 'server',
        activities: response.data.activities.length,
      });
    } catch (error) {
      console.error('Failed loading time catalog:', error);
    }
  }

  private applyCatalog(catalog: TimeCatalog): void {
    this.activities$$.set(catalog.activities);
    this.variants$$.set(catalog.variants);
  }

  private writeCache(): void {
    this.localStorageService.setUserScoped<TimeCatalog>(CATALOGUE_STORAGE_KEY, {
      activities: this.activities$$(),
      variants: this.variants$$(),
    });
  }

  // Runs a write request and resolves with its response once the server confirmed it, or null
  // when it failed — callers only touch local state on a non-null result. An error the server
  // tells apart by its code gets its own text, any other the generic one.
  private async send<T>(request$: Observable<T>, messages: MutationMessages): Promise<T | null> {
    try {
      const response = await firstValueFrom(request$);
      this.notificationService.addNotification('success', messages.success);
      return response;
    } catch (error) {
      console.error('Time catalog write failed:', error);
      this.notificationService.addNotification('error', codedErrorText(error) ?? messages.error);
      return null;
    }
  }

  //                                                           ~~~ ACTIVITIES ~~~

  // The server also creates the activity's first variant, named like it, and returns both ids.
  public async createActivity(input: TimeActivityInput): Promise<boolean> {
    const response = await this.send(this.http.post<CreateActivityResponse>('/api/time/activities', input), {
      success: (t) => t.time.notify.activityAdded,
      error: (t) => t.time.notify.activitySaveFailed,
    });
    if (!response) return false;
    const now = new Date().toISOString();
    const { id, variantId } = response.data;
    this.activities$$.update((activities) => [...activities, { ...input, id, createdAt: now, updatedAt: now }]);
    this.variants$$.update((variants) => [
      ...variants,
      {
        id: variantId,
        activityId: id,
        name: input.name,
        isBackground: false,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    this.writeCache();
    return true;
  }

  public async updateActivity(activityId: number, input: TimeActivityInput): Promise<boolean> {
    const response = await this.send(this.http.put(`/api/time/activities/${activityId}`, input), {
      success: (t) => t.time.notify.changesSaved,
      error: (t) => t.time.notify.changesSaveFailed,
    });
    if (!response) return false;
    this.activities$$.update((activities) =>
      activities.map((activity) => (activity.id === activityId ? { ...activity, ...input } : activity)),
    );
    this.writeCache();
    return true;
  }

  //                                                             ~~~ VARIANTS ~~~

  public async createVariant(input: TimeVariantInput): Promise<boolean> {
    const response = await this.send(this.http.post<CreateResponse>('/api/time/variants', input), {
      success: (t) => t.time.notify.variantAdded,
      error: (t) => t.time.notify.variantSaveFailed,
    });
    if (!response) return false;
    const now = new Date().toISOString();
    this.variants$$.update((variants) => [
      ...variants,
      { ...input, id: response.data.id, createdAt: now, updatedAt: now },
    ]);
    this.writeCache();
    return true;
  }

  public async updateVariant(variantId: number, input: TimeVariantInput): Promise<boolean> {
    const response = await this.send(this.http.put(`/api/time/variants/${variantId}`, input), {
      success: (t) => t.time.notify.changesSaved,
      error: (t) => t.time.notify.changesSaveFailed,
    });
    if (!response) return false;
    this.variants$$.update((variants) =>
      variants.map((variant) => (variant.id === variantId ? { ...variant, ...input } : variant)),
    );
    this.writeCache();
    return true;
  }

  public async deleteVariant(variantId: number): Promise<boolean> {
    const response = await this.send(this.http.delete(`/api/time/variants/${variantId}`), {
      success: (t) => t.time.notify.variantDeleted,
      error: (t) => t.time.notify.variantDeleteFailed,
    });
    if (!response) return false;
    this.variants$$.update((variants) => variants.filter((variant) => variant.id !== variantId));
    this.writeCache();
    return true;
  }
}

// Backend errors come back as `{ success: false, error: "<message>", code?: "<code>" }`. The
// message is for logs only: what the user reads comes from the dictionary, by the code.
function codedErrorText(error: unknown): NotificationText | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const body: unknown = error.error;
  if (typeof body !== 'object' || body === null || !('code' in body)) return null;
  switch (body.code) {
    case ApiErrorCode.VariantInUse:
      return (t) => t.time.notify.variantInUse;
    case ApiErrorCode.VariantLastOfActivity:
      return (t) => t.time.notify.variantLastOfActivity;
    default:
      return null;
  }
}
