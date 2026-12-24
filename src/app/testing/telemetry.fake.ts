import { TelemetryService } from '@app/services/telemetry.service';

// TelemetryService is itself heavy (injects HttpClient/Router/DeviceInfoService/LocalStorageService,
// runs setTimeout-based timers and global listeners in its constructor). Every Группа B/C test that
// has it as a direct dependency should override it via this fake instead of letting TestBed
// construct the real thing — see plans/29-frontend-unit-test-coverage.implementation-plan.md.
export function createTelemetryFake(): Pick<TelemetryService, 'record' | 'recordAfterPaint' | 'logError'> {
  return {
    record: () => {},
    recordAfterPaint: async () => {},
    logError: () => {},
  };
}
