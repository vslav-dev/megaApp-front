import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import { measureTextWidthPx } from '@app/shared/text-measure';

const MIN_GAP_PX = 4;
// Must match .seg-lines' line-height in segment-label.scss.
const LINE_HEIGHT_PX = 13;
const NBSP = ' ';

// The name on the left; the duration on the right when there is room for both. Start and end
// times are not shown: the hour grid already tells them.
@Component({
  selector: 'segment-label',
  templateUrl: './segment-label.html',
  styleUrl: './segment-label.scss',
})
export class SegmentLabel {
  public readonly nameInput = input.required<string>();
  public readonly durationLabelInput = input.required<string>();
  public readonly isTrueStartInput = input.required<boolean>();
  public readonly isTrueEndInput = input.required<boolean>();

  // NBSP after the arrow keeps it glued to the first word when the name wraps.
  protected readonly nameText$$ = computed(() => (this.isTrueStartInput() ? '' : `◂${NBSP}`) + this.nameInput());
  protected readonly durationText$$ = computed(() => this.durationLabelInput() + (this.isTrueEndInput() ? '' : ' ▸'));

  protected readonly isDurationShown$$ = computed(() => {
    const font = this.fontString$$();
    if (!font) return false;
    const nameW = measureTextWidthPx(this.nameText$$(), font);
    const durationW = measureTextWidthPx(this.durationText$$(), font);
    return nameW + MIN_GAP_PX + durationW <= this.containerWidthPx$$();
  });

  // A name too wide for one line wraps by words onto as many lines as the height holds (two or
  // more), never breaking a word: a word too wide for a line is cut with an ellipsis, and the
  // last line takes all the words left, cut the same way. Null: the single-line layout.
  protected readonly nameLines$$ = computed<string[] | null>(() => {
    const font = this.fontString$$();
    const width = this.containerWidthPx$$();
    const maxLines = Math.floor(this.containerHeightPx$$() / LINE_HEIGHT_PX);
    const name = this.nameText$$();
    if (!font || maxLines < 2 || measureTextWidthPx(name, font) <= width) return null;

    const lines: string[] = [];
    for (const word of name.split(' ')) {
      const last = lines.at(-1);
      if (last !== undefined && measureTextWidthPx(`${last} ${word}`, font) <= width) {
        lines[lines.length - 1] = `${last} ${word}`;
      } else {
        lines.push(word);
      }
    }
    if (lines.length < 2) return null;
    return [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')];
  });

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly containerWidthPx$$ = signal(0);
  private readonly containerHeightPx$$ = signal(0);
  private readonly fontString$$ = signal('');

  public constructor() {
    afterNextRender(() => {
      const rect = this.hostElement.getBoundingClientRect();
      this.containerWidthPx$$.set(rect.width);
      this.containerHeightPx$$.set(rect.height);
      this.fontString$$.set(getComputedStyle(this.hostElement).font);

      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        this.containerWidthPx$$.set(entry.contentRect.width);
        this.containerHeightPx$$.set(entry.contentRect.height);
        this.fontString$$.set(getComputedStyle(this.hostElement).font);
      });
      observer.observe(this.hostElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
