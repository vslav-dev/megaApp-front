import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navigation } from '@app/components/navigation/navigation';
import { Notifications } from '@app/components/notifications/notifications';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { FullscreenService } from '@app/services/fullscreen.service';
import { I18nService } from '@app/services/i18n.service';
import { NavigationService } from '@app/services/navigation.service';
import { TelemetryService } from '@app/services/telemetry.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  imports: [Navigation, RouterOutlet, Notifications],
})
export class MainAppComponent implements OnInit {
  protected readonly AuthSessionState = AuthSessionState;

  protected readonly navigationService = inject(NavigationService);
  protected readonly authService = inject(AuthService);
  private readonly telemetryService = inject(TelemetryService);
  // Created at boot so <html lang> follows the language from the first render.
  protected readonly t$$ = inject(I18nService).t$$;

  public constructor() {
    // Created at boot: the first tap after a launch returns the page to fullscreen.
    inject(FullscreenService);
  }

  public ngOnInit(): void {
    void this.authService.ensureBootstrapped();
  }
}
