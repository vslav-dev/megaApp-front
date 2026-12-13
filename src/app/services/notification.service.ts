import { Service, signal, WritableSignal } from '@angular/core';
import { NOTIFICATION_DEFAULT_DURATION_MS } from '@app/shared/const';
import { Dictionary } from '@app/shared/i18n/en';
import { randomUuid } from '@app/shared/uuid';

// A ready text, or a pick from the dictionary made when the toast is shown. Services that I18nService
// itself depends on (settings, sync, network) can't inject it, so they hand over the pick instead.
export type NotificationText = string | ((t: Dictionary) => string);

export function resolveNotificationText(text: NotificationText, t: Dictionary): string {
  return typeof text === 'string' ? text : text(t);
}

export interface NotificationMessage {
  id: string;
  type: 'error' | 'warning' | 'info' | 'success';
  message: NotificationText;
  timestamp: number;
  persistent: boolean;
}

export interface AddNotificationOptions {
  persistent?: boolean;
  durationMs?: number;
}

@Service()
export class NotificationService {
  public readonly notifications$$: WritableSignal<NotificationMessage[]> = signal([]);

  public showSyncError(message: NotificationText): void {
    this.addNotification('error', (t) => t.app.syncError(resolveNotificationText(message, t)));
  }

  public showOfflineMode(): void {
    this.addNotification('warning', (t) => t.app.offline);
  }

  public addNotification(
    type: NotificationMessage['type'],
    message: NotificationText,
    options?: AddNotificationOptions,
  ): string {
    const notification: NotificationMessage = {
      id: randomUuid(),
      type,
      message,
      timestamp: Date.now(),
      persistent: options?.persistent ?? false,
    };

    this.notifications$$.update((current) => [...current, notification]);

    if (!options?.persistent) {
      const durationMs = options?.durationMs ?? NOTIFICATION_DEFAULT_DURATION_MS;
      setTimeout(() => this.removeNotification(notification.id), durationMs);
    }

    return notification.id;
  }

  public removeNotification(id: string): void {
    this.notifications$$.update((current) => current.filter((n) => n.id !== id));
  }

  public clearAll(): void {
    this.notifications$$.set([]);
  }
}
