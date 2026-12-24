import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import { MetricCardExpansionService } from '@app/services/metric-card-expansion.service';
import { MetricsHealthService } from '@app/services/metrics-health.service';
import { MetricsSettingsService } from '@app/services/metrics-settings.service';
import { MetricsService } from '@app/services/metrics.service';
import { NetworkService } from '@app/services/network.service';
import { NotificationService } from '@app/services/notification.service';
import { SyncEngineService } from '@app/services/sync-engine.service';
import { Language } from '@app/shared/i18n/language';
import { COMPOSITE_SERVICE_KEY,MetricsScopeEntry } from '@app/shared/types';
import { createI18nFake } from '@app/testing/i18n.fake';
import { Subject } from 'rxjs';
import { MetricsDashboard } from './metrics-dashboard';

const ACCOUNT = 'estimated_account_value';
const PAPER = 'paper_equity_usd';

function setup(savedComposites: Record<string, number>) {
  const setScope = vi.fn<(scope: MetricsScopeEntry[]) => void>();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: I18nService, useValue: { ...createI18nFake(), language$$: signal(Language.En) } },
      { provide: DeviceInfoService, useValue: { isCompact$$: signal(false) } },
      { provide: MetricCardExpansionService, useValue: {} },
      { provide: MetricsHealthService, useValue: { services$$: signal([]) } },
      {
        provide: MetricsService,
        useValue: {
          isRefreshing$$: signal(false),
          knownServices$$: signal(new Set()),
          seriesFor: () => signal([]),
          setScope,
          unsubscribe: vi.fn(),
        },
      },
      // The settings service is real: what the cards write is what the Save button sends.
      {
        provide: LocalStorageService,
        useValue: {
          get: () => null,
          set: vi.fn(),
          getUserScoped: () => ({
            dashboardSelection: { [COMPOSITE_SERVICE_KEY]: savedComposites },
            dashboardServiceSelection: { [COMPOSITE_SERVICE_KEY]: 1 },
          }),
          setUserScoped: vi.fn(),
        },
      },
      { provide: NetworkService, useValue: { wsMessages$: new Subject() } },
      { provide: NotificationService, useValue: { showSyncError: vi.fn() } },
      { provide: SyncEngineService, useValue: { addOperation: vi.fn() } },
      {
        provide: AuthService,
        useValue: { sessionState$$: signal(AuthSessionState.Unknown), sessionGeneration$$: signal(0) },
      },
    ],
  });
  // Only the class is under test here: the template pulls in the charts and half of the ui-kit.
  TestBed.overrideComponent(MetricsDashboard, { set: { template: '', imports: [] } });
  const fixture = TestBed.createComponent(MetricsDashboard);
  fixture.detectChanges();
  const dashboard = fixture.componentInstance;

  return {
    dashboard,
    settings: TestBed.inject(MetricsSettingsService),
    httpMock: TestBed.inject(HttpTestingController),
    shownNames: () => dashboard['dashboardRows$$']().flatMap(({ cards }) => cards.map((card) => card.technicalName)),
    requestedServices: () => {
      fixture.detectChanges();
      return setScope.mock.lastCall?.[0].map(({ service }) => service);
    },
  };
}

describe('MetricsDashboard composite cards', () => {
  it('shows only the selected sums, in their order, and loads only their metrics', () => {
    const { shownNames, requestedServices } = setup({ [ACCOUNT]: 2, [PAPER]: 1 });

    expect(shownNames()).toEqual([PAPER, ACCOUNT]);
    expect(requestedServices()).toEqual(['spread-capture-bot-v3', 'spread-capture-bot-v4', 'polyprices-paper-bot-v2']);
  });

  it('takes an unchecked sum off the dashboard and sends the new selection on save', async () => {
    const { dashboard, settings, httpMock, shownNames, requestedServices } = setup({ [ACCOUNT]: 1, [PAPER]: 2 });
    expect(settings.isDirty$$()).toBe(false);

    dashboard['toggleDashboardMetric'](COMPOSITE_SERVICE_KEY, ACCOUNT, false);

    expect(shownNames()).toEqual([PAPER]);
    expect(requestedServices()).toEqual(['polyprices-paper-bot-v2']);
    expect(settings.isDirty$$()).toBe(true);

    const saved = settings.saveNow();
    const request = httpMock.expectOne('/api/settings/metrics');
    expect(request.request.body.dashboardSelection).toEqual({ [COMPOSITE_SERVICE_KEY]: { [PAPER]: 2 } });
    request.flush(null);
    await saved;
    expect(settings.isDirty$$()).toBe(false);
  });

  it('offers every sum on its own panel, checked only if selected', () => {
    const { dashboard } = setup({ [PAPER]: 1 });
    dashboard['expandedPanel$$'].set(COMPOSITE_SERVICE_KEY);

    const cards = dashboard['compositeGroups$$']().flatMap((group) => group.cards);

    expect(cards.length).toBe(10);
    expect(cards.filter((card) => card.isDashboardEnabled).map((card) => card.technicalName)).toEqual([PAPER]);
  });

  it('ignores a saved sum that is no longer defined', () => {
    const { shownNames } = setup({ gone: 1, [PAPER]: 2 });

    expect(shownNames()).toEqual([PAPER]);
  });
});
