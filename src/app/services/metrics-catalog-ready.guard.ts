import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { MetricsCatalogService } from '@app/services/metrics-catalog.service';

export const metricsCatalogReadyGuard: CanActivateFn = async () => {
  await inject(MetricsCatalogService).restore();
  return true;
};
