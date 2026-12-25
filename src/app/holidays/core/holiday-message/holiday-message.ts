import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { HolidayService } from '@app/holidays/core/holiday.service';
import { prefersReducedMotion } from '@app/holidays/core/reduced-motion';

const TURN_MS = 5000;

// Wraps a screen's own text and lets the holiday message take turns with it. With no message it only
// shows the wrapped text.
@Component({
  selector: 'holiday-message',
  templateUrl: './holiday-message.html',
  styleUrl: './holiday-message.scss',
})
export class HolidayMessage {
  // The wrapped text itself: a change brings it back at once. Null = there is none, the message stays.
  public readonly ownTextInput = input.required<string | null>();
  // Keeps the own text on, e.g. while the card is open.
  public readonly isOwnTextPinnedInput = input(false);

  protected readonly message$$ = inject(HolidayService).dayCardMessage$$;

  // The turns depend on this and not on the text: a countdown changes its text every minute.
  private readonly hasMessage$$ = computed(() => this.message$$() !== null);
  private readonly isMessageTurn$$ = signal(false);

  protected readonly isMessageShown$$ = computed(() => {
    if (!this.hasMessage$$()) return false;
    return this.ownTextInput() === null || this.isMessageTurn$$();
  });

  private readonly turnsEffect$$ = effect((onCleanup) => {
    this.isMessageTurn$$.set(false);
    const hasTurns = this.hasMessage$$() && this.ownTextInput() !== null && !this.isOwnTextPinnedInput();
    if (!hasTurns || prefersReducedMotion()) return;

    const timerId = setInterval(() => this.isMessageTurn$$.update((isMessageTurn) => !isMessageTurn), TURN_MS);
    onCleanup(() => clearInterval(timerId));
  });
}
