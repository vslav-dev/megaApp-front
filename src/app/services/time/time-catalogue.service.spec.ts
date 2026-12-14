import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import { NotificationService } from '@app/services/notification.service';
import { TelemetryService } from '@app/services/telemetry.service';
import { TimeActivity, TimeCatalog, TimeVariant } from '@app/shared/time-types';
import { createTelemetryFake } from '@app/testing/telemetry.fake';
import { TimeCatalogueService } from './time-catalogue.service';

const media: TimeActivity = { id: 1, name: 'Media', color: '#993366', isArchived: false, createdAt: '', updatedAt: '' };

function variant(id: number, overrides: Partial<TimeVariant> = {}): TimeVariant {
  return {
    id,
    activityId: media.id,
    name: `Variant ${id}`,
    isBackground: false,
    isArchived: false,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

function setup() {
  const storage = new Map<string, unknown>();
  const addNotification = vi.fn();

  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: LocalStorageService,
        useValue: {
          getUserScoped: (key: string) => storage.get(key) ?? null,
          setUserScoped: (key: string, value: unknown) => storage.set(key, value),
        },
      },
      { provide: NotificationService, useValue: { addNotification } },
      { provide: AuthService, useValue: { sessionState$$: signal(AuthSessionState.Authenticated) } },
      { provide: TelemetryService, useValue: createTelemetryFake() },
    ],
  });

  return {
    service: TestBed.inject(TimeCatalogueService),
    httpMock: TestBed.inject(HttpTestingController),
    storage,
    addNotification,
  };
}

describe('TimeCatalogueService.loadData', () => {
  it('applies and caches the catalogue from the server', async () => {
    const { service, httpMock, storage } = setup();
    const youtube = variant(2, { name: 'Youtube', isBackground: true });
    const catalog: TimeCatalog = { activities: [media], variants: [youtube, variant(3)] };

    service.loadData();
    httpMock.expectOne('/api/time/catalog').flush({ success: true, data: catalog });
    await Promise.resolve();

    expect(service.activityById$$().get(1)).toEqual(media);
    expect(
      service
        .variantsByActivityId$$()
        .get(1)
        ?.map((v) => v.id),
    ).toEqual([2, 3]);
    expect(storage.get('time_catalogue')).toEqual(catalog);
    httpMock.verify();
  });
});

describe('TimeCatalogueService.backgroundVariants$$', () => {
  it('lists only active background variants', () => {
    const { service } = setup();
    service.variants$$.set([
      variant(1, { isBackground: true }),
      variant(2, { isBackground: true, isArchived: true }),
      variant(3),
    ]);

    expect(service.backgroundVariants$$().map((v) => v.id)).toEqual([1]);
  });
});

describe('TimeCatalogueService mutations', () => {
  it('adds a created variant with the server id only after the server confirmed it', async () => {
    const { service, httpMock, addNotification } = setup();

    const saved = service.createVariant({ activityId: 1, name: 'Youtube', isBackground: true, isArchived: false });
    expect(service.variants$$()).toEqual([]);

    httpMock.expectOne('/api/time/variants').flush({ success: true, data: { id: 9 } });

    expect(await saved).toBe(true);
    expect(service.variants$$().map((v) => [v.id, v.name])).toEqual([[9, 'Youtube']]);
    expect(addNotification).toHaveBeenCalledWith('success', 'Variant added');
    httpMock.verify();
  });

  it('adds a created activity together with its first variant, without a reload', async () => {
    const { service, httpMock } = setup();

    const saved = service.createActivity({ name: 'Meal', color: '#993366', isArchived: false });
    httpMock.expectOne('/api/time/activities').flush({ success: true, data: { id: 5, variantId: 6 } });

    expect(await saved).toBe(true);
    expect(service.activities$$().map((a) => [a.id, a.name, a.color])).toEqual([[5, 'Meal', '#993366']]);
    expect(
      service
        .variantsByActivityId$$()
        .get(5)
        ?.map((v) => [v.id, v.name, v.isBackground]),
    ).toEqual([[6, 'Meal', false]]);
    httpMock.verify();
  });

  it('leaves state unchanged on a refusal and shows the server reason', async () => {
    const { service, httpMock, addNotification } = setup();
    service.variants$$.set([variant(3)]);

    const deleted = service.deleteVariant(3);
    httpMock
      .expectOne('/api/time/variants/3')
      .flush({ success: false, error: 'Variant is used by existing entries' }, { status: 409, statusText: 'Conflict' });

    expect(await deleted).toBe(false);
    expect(service.variants$$().map((v) => v.id)).toEqual([3]);
    expect(addNotification).toHaveBeenCalledWith('error', 'Variant is used by existing entries');
    httpMock.verify();
  });

  it('falls back to the generic message when the server gives no reason', async () => {
    const { service, httpMock, addNotification } = setup();

    const saved = service.updateActivity(1, { name: 'Media', color: '#000000', isArchived: false });
    httpMock.expectOne('/api/time/activities/1').flush(null, { status: 500, statusText: 'Server Error' });

    expect(await saved).toBe(false);
    expect(addNotification).toHaveBeenCalledWith('error', 'Failed to save changes');
    httpMock.verify();
  });

  it('removes a variant once the delete is confirmed', async () => {
    const { service, httpMock } = setup();
    service.variants$$.set([variant(3)]);

    const deleted = service.deleteVariant(3);
    httpMock.expectOne('/api/time/variants/3').flush({ success: true });

    expect(await deleted).toBe(true);
    expect(service.variants$$()).toEqual([]);
    httpMock.verify();
  });
});
