import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { computed, ErrorHandler, inject, provideCheckNoChangesConfig, Signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { NavigationError, provideRouter, withNavigationErrorHandler } from '@angular/router';
import { routes } from '@app/app-routes';
import { MainAppComponent } from '@app/app.component';
import { authInterceptor } from '@app/services/auth.interceptor';
import { I18nService } from '@app/services/i18n.service';
import { NotificationService } from '@app/services/notification.service';
import { TelemetryErrorHandler, TelemetryService } from '@app/services/telemetry.service';
import { purgeStaleCacheVersions } from '@app/shared/cache';
import { logBuildInfo } from '@app/shared/build-info';
import { allowChunkReload, isChunkLoadError } from '@app/shared/chunk-load-error';
import { idbPurgeStaleKvEntries } from '@app/shared/idb-cache';
import { V_TEXTS, VTexts } from '@ui-kit/texts';

purgeStaleCacheVersions();
void idbPurgeStaleKvEntries();
void logBuildInfo();

function handleNavigationError(error: NavigationError): void {
  console.error('🧭 Navigation failed:', error.url, error.error);
  inject(TelemetryService).logError(error.error, { route: error.url });

  // A deploy removed the old chunks: load the fresh build straight at the target, not at the page still shown
  if (isChunkLoadError(error.error) && allowChunkReload()) {
    window.location.assign(error.url);
    return;
  }

  inject(NotificationService).addNotification('error', (t) => t.app.pageLoadFailed);
}

// The kit's texts follow the app language. The service comes from the factory's injection context:
// the computed runs later, on its first read, where inject() is no longer allowed.
function uiKitTexts(i18nService: I18nService): Signal<VTexts> {
  return computed(() => i18nService.t$$().uiKit);
}

bootstrapApplication(MainAppComponent, {
  providers: [
    // Zoneless is the default; the exhaustive dev-mode check turns any state change that skipped signals into an NG0100 error.
    provideCheckNoChangesConfig({ exhaustive: true }),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(routes, withNavigationErrorHandler(handleNavigationError)),
    { provide: ErrorHandler, useClass: TelemetryErrorHandler },
    { provide: V_TEXTS, useFactory: () => uiKitTexts(inject(I18nService)) },
  ],
}).catch((err) => console.error(err));
