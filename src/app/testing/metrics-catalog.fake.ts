import { signal, WritableSignal } from '@angular/core';
import { MetricsCatalogService } from '@app/services/metrics-catalog.service';
import { MetricsCatalog, parseMetricsCatalog } from '@app/shared/metrics-catalog';
import { NEVER } from 'rxjs';

export const EN_RU = (text: string) => ({ en: text, ru: `${text} (ru)` });

// A metric the way Flatline sends it.
export function metricFixture(name: string, overrides: Record<string, unknown> = {}): object {
  return { name, label: EN_RU(`Label ${name}`), description: EN_RU(`About ${name}`), rollup: 'avg', unit: 'count', ...overrides };
}

interface CatalogFixture {
  services?: { service: string; variants?: string[]; hidden?: boolean; metrics: object[] }[];
  composites?: object[];
  recalculated?: { service: string; metric: string; at: number }[] | null;
}

// The document Flatline answers with; every service has one group.
export function catalogText({ services = [], composites = [], recalculated = [] }: CatalogFixture = {}): string {
  return JSON.stringify({
    services: services.map(({ metrics, ...service }) => ({
      ...service,
      groups: [{ id: 'main', label: EN_RU('Main'), metrics }],
    })),
    composites,
    recalculated,
  });
}

export function catalogFixture(fixture: CatalogFixture = {}): MetricsCatalog {
  return parseMetricsCatalog(catalogText(fixture));
}

// For the services and components that only read the catalog; a test changes it by setting catalog$$.
export function createMetricsCatalogFake(
  catalog = new MetricsCatalog(),
): Pick<MetricsCatalogService, 'keepFresh' | 'refresh'> & { catalog$$: WritableSignal<MetricsCatalog> } {
  return { catalog$$: signal(catalog), keepFresh: () => NEVER, refresh: vi.fn() };
}
