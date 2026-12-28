import { Component, computed, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';

// Movement before a gesture counts as a swipe or a scroll: small enough to feel immediate, big
// enough that a tap with a slightly moving finger stays a tap.
const DIRECTION_LOCK_PX = 8;
// Released past this share of the actions' width, the row settles open; otherwise it springs back.
const OPEN_THRESHOLD_SHARE = 0.4;
// A quick flick settles by its direction, however short it was.
const FLICK_SPEED_PX_PER_MS = 0.3;

// Where a released swipe settles: a quick flick goes its own way, however short; a slow drag opens
// once past the threshold share of the actions' width. offsetPx is ≤ 0 (left of the resting place).
export function isSwipeSettledOpen(offsetPx: number, actionsWidthPx: number, speedPxPerMs: number): boolean {
  if (Math.abs(speedPxPerMs) >= FLICK_SPEED_PX_PER_MS) return speedPxPerMs < 0;
  return -offsetPx > actionsWidthPx * OPEN_THRESHOLD_SHARE;
}

interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  startOffsetPx: number;
  startedAt: number;
  isSwiping: boolean;
}

// A list row with actions (edit, delete, ...). Touch: the row slides left to reveal the actions
// behind it, as in mail apps; left, so it never fights the system "back" swipe from the left edge.
// Mouse: the actions show on hover, pinned to the row's right edge.
// The parent keeps at most one row open: it owns isOpenInput and follows openChangeOutput.
@Component({
  selector: 'swipe-row',
  templateUrl: './swipe-row.html',
  styleUrl: './swipe-row.scss',
  host: {
    class: 'group',
    '[class.is-touch]': 'deviceInfoService.isTouch$$()',
    '[style.--swipe-reveal]': 'revealShare$$()',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
  },
})
export class SwipeRow {
  public readonly isOpenInput = input<boolean>(false);

  public readonly openChangeOutput = output<boolean>();

  private readonly actionsElem = viewChild.required<ElementRef<HTMLElement>>('actionsElem');

  protected readonly deviceInfoService = inject(DeviceInfoService);
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // Offset while the finger is down; null when the row rests at its open or closed position.
  private readonly dragOffsetPx$$ = signal<number | null>(null);
  private drag: Drag | null = null;
  // The browser may follow a swipe with a click; that click must not toggle the row back.
  private isNextClickSuppressed = false;

  private readonly offsetPx$$ = computed(() => {
    const dragOffset = this.dragOffsetPx$$();
    if (dragOffset !== null) return dragOffset;
    return this.isOpenInput() ? -this.actionsWidthPx() : 0;
  });

  protected readonly contentTransform$$ = computed(() => `translateX(${this.offsetPx$$()}px)`);
  // How far the actions are revealed, 0 (closed) to 1 (open): the row's tint follows the finger.
  // At rest it needs no measuring: rendering a row never forces a layout.
  protected readonly revealShare$$ = computed(() => {
    const dragOffsetPx = this.dragOffsetPx$$();
    if (dragOffsetPx === null) return this.isOpenInput() ? 1 : 0;
    const actionsWidthPx = this.actionsWidthPx();
    return actionsWidthPx > 0 ? Math.min(1, -dragOffsetPx / actionsWidthPx) : 0;
  });
  protected readonly isDragging$$ = computed(() => this.dragOffsetPx$$() !== null);

  protected onPointerDown(event: PointerEvent): void {
    this.isNextClickSuppressed = false;
    if (event.pointerType === 'mouse' || !this.deviceInfoService.isTouch$$()) return;
    if (!this.actionsElem().nativeElement.childElementCount) return; // no actions right now: nothing to reveal
    this.drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffsetPx: this.offsetPx$$(),
      startedAt: event.timeStamp,
      isSwiping: false,
    };
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.isSwiping) {
      if (Math.abs(dy) > DIRECTION_LOCK_PX && Math.abs(dy) >= Math.abs(dx)) {
        this.drag = null; // a vertical scroll: the browser takes it (touch-action: pan-y)
        return;
      }
      if (Math.abs(dx) <= DIRECTION_LOCK_PX) return;
      drag.isSwiping = true;
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      if (!this.isOpenInput()) this.openChangeOutput.emit(true); // closes any other open row
    }

    const maxOffsetPx = this.actionsWidthPx();
    this.dragOffsetPx$$.set(Math.min(0, Math.max(-maxOffsetPx, drag.startOffsetPx + dx)));
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;
    this.drag = null;
    const offsetPx = this.dragOffsetPx$$();
    if (!drag?.isSwiping || offsetPx === null) return;

    const speedPxPerMs = (event.clientX - drag.startX) / Math.max(1, event.timeStamp - drag.startedAt);
    const isOpen = isSwipeSettledOpen(offsetPx, this.actionsWidthPx(), speedPxPerMs);
    this.dragOffsetPx$$.set(null);
    this.isNextClickSuppressed = true;
    this.openChangeOutput.emit(isOpen);
  }

  protected onPointerCancel(): void {
    if (!this.drag) return;
    this.drag = null;
    this.dragOffsetPx$$.set(null);
  }

  // A tap on an open row closes it.
  protected onContentClick(): void {
    if (this.isNextClickSuppressed) {
      this.isNextClickSuppressed = false;
      return;
    }
    if (this.isOpenInput()) this.openChangeOutput.emit(false);
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    if (this.isOpenInput() && !this.hostElement.contains(event.target as Node)) this.openChangeOutput.emit(false);
  }

  // An action button was used: the row closes behind it.
  protected onActionClick(): void {
    if (this.isOpenInput()) this.openChangeOutput.emit(false);
  }

  private actionsWidthPx(): number {
    return this.actionsElem().nativeElement.offsetWidth;
  }
}
