import { Component, effect, inject, viewChild } from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { NotificationService, NotificationText, resolveNotificationText } from '@app/services/notification.service';
import { ANIMATION_CLASSES } from '@app/shared/animations';
import { VToast } from '@ui-kit/components/v-toast/v-toast';
import { VTopLayerDirective } from '@ui-kit/directives/top-layer.directive';

@Component({
  selector: 'notifications',
  templateUrl: './notifications.html',
  host: {
    '(document:v-modal-opened)': 'raise()',
    '(document:fullscreenchange)': 'raise()',
  },
  imports: [VToast, VTopLayerDirective],
})
export class Notifications {
  protected readonly notificationService = inject(NotificationService);
  protected readonly AnimationClass = ANIMATION_CLASSES;

  private readonly topLayer = viewChild.required(VTopLayerDirective);

  private readonly t$$ = inject(I18nService).t$$;
  // The top layer stacks by order of entry: toasts re-enter it on every new toast, every modal opening
  // and every fullscreen change to stay above modals and the page.
  private readonly raiseOnNewToastEffect = effect(() => {
    this.notificationService.notifications$$();
    this.raise();
  });

  protected raise(): void {
    this.topLayer().bringToFront();
  }

  protected text(message: NotificationText): string {
    return resolveNotificationText(message, this.t$$());
  }

  protected dismiss(id: string): void {
    this.notificationService.removeNotification(id);
  }
}
