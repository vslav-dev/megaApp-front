import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge } from 'rxjs';
import { I18nService } from '@app/services/i18n.service';
import { KeyboardService } from '@app/services/keyboard.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { ChoiceKind, TimeChoiceRankingService } from '@app/services/time/time-choice-ranking.service';
import { TimeActivity, TimeEntrySelection, TimeVariant } from '@app/shared/time-types';
import { VTopLayerDirective } from '@ui-kit/directives/top-layer.directive';

const VIEWPORT_MARGIN_PX = 8;

// The columns in their order, from the click point outwards.
const PickerColumn = {
  Activities: 0,
  Variants: 1,
  Backgrounds: 2,
} as const;

type PickerColumn = (typeof PickerColumn)[keyof typeof PickerColumn];

export interface PickerAnchor {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const KeyCode = {
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  Enter: 'Enter',
} as const;

// Three columns: activities → the hovered activity's variants → backgrounds for the hovered
// variant. Hovering opens the next column; a click on a variant or a background saves at once.
// Every column is ranked by TimeChoiceRankingService for the slot's hour of day.
// A click on an activity saves its first variant — the likeliest one, at the top of the second
// column. On touch, where there is no hover, the first tap on an item that has a next
// column opens it and the second tap saves.
// Keyboard: up and down pick an item in a column (in a new entry the first press takes the first
// or the last activity; an edited entry starts on its background or variant), picking opens the
// next column as hovering does; the arrow toward the next column goes into it, the other one back;
// Enter does what a click on the picked item would, but never toggles a background off.
@Component({
  selector: 'activity-picker',
  templateUrl: './activity-picker.html',
  styleUrl: './activity-picker.scss',
  host: {
    '(document:keydown.escape)': 'close()',
  },
  imports: [VTopLayerDirective],
})
export class ActivityPicker implements OnInit {
  // The block the picker is for, in viewport pixels: the panel drops from it like a menu.
  public readonly anchorInput = input.required<PickerAnchor>();
  // Hour of day (0–23) the slot starts at: what is usually done then goes first in each column.
  public readonly hourInput = input.required<number>();
  // Edit mode: the entry's current selection, highlighted and opened. Create mode: null.
  public readonly initialSelectionInput = input<TimeEntrySelection | null>(null);

  public readonly confirmOutput = output<TimeEntrySelection>();
  public readonly closeOutput = output<void>();

  private readonly activitiesColumnElem = viewChild<ElementRef<HTMLElement>>('activitiesColumnElem');
  private readonly variantsSizerElem = viewChild<ElementRef<HTMLElement>>('variantsSizerElem');
  private readonly backgroundsSizerElem = viewChild<ElementRef<HTMLElement>>('backgroundsSizerElem');
  private readonly panelElem = viewChild<ElementRef<HTMLElement>>('panelElem');

  private readonly injector = inject(Injector);
  private readonly timeCatalogueService = inject(TimeCatalogueService);
  private readonly timeChoiceRankingService = inject(TimeChoiceRankingService);
  protected readonly t$$ = inject(I18nService).t$$;

  protected readonly openActivityId$$ = signal<number | null>(null);
  // The variant a background would be added to.
  protected readonly backgroundTarget$$ = signal<TimeVariant | null>(null);
  // The column the arrow keys move in, null before the first one; the picked item of the first
  // two columns is the open activity and the targeted variant, of the third this one.
  private readonly keyboardColumn$$ = signal<PickerColumn | null>(null);
  protected readonly keyboardBackgroundId$$ = signal<number | null>(null);
  protected readonly isPositioned$$ = signal(false);
  protected readonly fixedTop$$ = signal(0);
  // Like a cascading menu: the activities column stays at the block's left edge for good, and the
  // next columns open to the right — unless the widest they can get (measured once on open) would
  // not fit there; then the panel is pinned by the block's right edge and they open mirrored to the
  // left (backgrounds, variants, activities). The panel only ever grows away from the pinned edge.
  protected readonly opensLeft$$ = signal(false);
  // Until measured: every active variant and every background in hidden columns, for their widest.
  protected readonly isMeasuring$$ = signal(true);
  protected readonly allActiveVariants$$ = computed(() =>
    this.timeCatalogueService.variants$$().filter((variant) => !variant.isArchived),
  );
  protected readonly anchorX$$ = computed(() =>
    this.opensLeft$$() ? this.anchorInput().right : this.anchorInput().left,
  );
  // The activities column's own height, fixed once measured: the other columns scroll inside it.
  protected readonly panelHeightPx$$ = signal<number | null>(null);

  // An activity with nothing to choose inside (all its variants archived) is left out.
  protected readonly activities$$ = computed(() =>
    this.timeChoiceRankingService.rank(
      this.timeCatalogueService
        .activities$$()
        .filter((activity) => !activity.isArchived && this.activeVariantsOf(activity.id).length > 0),
      ChoiceKind.Activity,
      this.hourInput(),
    ),
  );

  protected readonly variants$$ = computed(() => {
    const activityId = this.openActivityId$$();
    if (activityId === null) return [];
    return this.rankedVariantsOf(activityId);
  });

  protected readonly allBackgrounds$$ = computed(() =>
    this.timeChoiceRankingService.rank(
      this.timeCatalogueService.backgroundVariants$$(),
      ChoiceKind.Background,
      this.hourInput(),
    ),
  );

  // Any background goes with any variant but itself: "Youtube + Youtube in the background" is the
  // only thing left out.
  protected readonly backgrounds$$ = computed(() => {
    const target = this.backgroundTarget$$();
    return target === null ? [] : this.backgroundsFor(target);
  });

  protected readonly isBackgroundColumnOpen$$ = computed(() => this.backgrounds$$().length > 0);

  private readonly keyboardService = inject(KeyboardService);
  // The board leaves these keys alone while the picker is open.
  private readonly keyboardSubscription = merge(
    ...[KeyCode.ArrowUp, KeyCode.ArrowDown, KeyCode.ArrowLeft, KeyCode.ArrowRight].map((code) =>
      this.keyboardService.shortcut$({ code, allowRepeat: true }),
    ),
    this.keyboardService.shortcut$({ code: KeyCode.Enter }),
  )
    .pipe(takeUntilDestroyed())
    .subscribe((event) => this.onKey(event.code));

  private readonly initialVariant$$ = computed(() => {
    const initial = this.initialSelectionInput();
    return initial ? this.timeCatalogueService.variantById$$().get(initial.variantId) : undefined;
  });

  public constructor() {
    afterNextRender(() => {
      const activitiesColumn = this.activitiesColumnElem()?.nativeElement;
      if (!activitiesColumn) return;
      const height = Math.min(activitiesColumn.offsetHeight, window.innerHeight - 2 * VIEWPORT_MARGIN_PX);
      this.panelHeightPx$$.set(height);
      this.placeVertically(height);

      // Each further column brings its 1px divider.
      const widestPx =
        activitiesColumn.offsetWidth +
        (this.variantsSizerElem()?.nativeElement.offsetWidth ?? 0) +
        (this.backgroundsSizerElem()?.nativeElement.offsetWidth ?? 0) +
        2;
      this.opensLeft$$.set(this.anchorInput().left + widestPx + VIEWPORT_MARGIN_PX > window.innerWidth);
      this.isMeasuring$$.set(false);
      this.isPositioned$$.set(true);
    });
  }

  public ngOnInit(): void {
    const initial = this.initialVariant$$();
    if (!initial) return;
    this.openActivityId$$.set(initial.activityId);
    this.backgroundTarget$$.set(initial);

    // The keys start where the eye does: on the entry's background, else on its variant.
    const backgroundId = this.initialSelectionInput()?.backgroundVariantId ?? null;
    const hasBackground = this.backgrounds$$().some((background) => background.id === backgroundId);
    this.keyboardColumn$$.set(hasBackground ? PickerColumn.Backgrounds : PickerColumn.Variants);
    this.keyboardBackgroundId$$.set(hasBackground ? backgroundId : null);
  }

  //                                                              ~~~ ACTIVITIES ~~~

  protected onActivityPointerEnter(event: PointerEvent, activity: TimeActivity): void {
    if (event.pointerType === 'mouse') this.openActivity(activity.id);
  }

  protected onActivityClick(activity: TimeActivity): void {
    if (this.openActivityId$$() !== activity.id) {
      this.openActivity(activity.id);
      return;
    }
    const [firstVariant] = this.rankedVariantsOf(activity.id);
    if (firstVariant) this.confirm({ variantId: firstVariant.id, backgroundVariantId: null });
  }

  private openActivity(activityId: number): void {
    this.openActivityId$$.set(activityId);
    this.targetVariant(null);
  }

  //                                                                ~~~ VARIANTS ~~~

  protected onVariantPointerEnter(event: PointerEvent, variant: TimeVariant): void {
    if (event.pointerType === 'mouse') this.targetVariant(variant);
  }

  protected onVariantClick(variant: TimeVariant): void {
    if (this.backgroundsFor(variant).length > 0 && this.backgroundTarget$$()?.id !== variant.id) {
      this.targetVariant(variant);
      return;
    }
    this.confirm({ variantId: variant.id, backgroundVariantId: null });
  }

  private targetVariant(variant: TimeVariant | null): void {
    this.backgroundTarget$$.set(variant);
    this.keyboardBackgroundId$$.set(null);
  }

  //                                                             ~~~ BACKGROUNDS ~~~

  protected onBackgroundClick(background: TimeVariant): void {
    const target = this.backgroundTarget$$();
    if (!target) return;
    // Clicking the entry's own current background again takes it off — a toggle, backgrounds only.
    const initial = this.initialSelectionInput();
    const isCurrent = initial?.variantId === target.id && initial.backgroundVariantId === background.id;
    this.confirm({ variantId: target.id, backgroundVariantId: isCurrent ? null : background.id });
  }

  //                                                                ~~~ KEYBOARD ~~~

  private onKey(code: string): void {
    const towardNext = this.opensLeft$$() ? KeyCode.ArrowLeft : KeyCode.ArrowRight;
    switch (code) {
      case KeyCode.ArrowUp:
        this.pickInColumn(-1);
        break;
      case KeyCode.ArrowDown:
        this.pickInColumn(1);
        break;
      case KeyCode.ArrowLeft:
      case KeyCode.ArrowRight:
        this.switchColumn(code === towardNext ? 1 : -1);
        break;
      case KeyCode.Enter:
        this.confirmPicked();
        break;
    }
  }

  // Moves through the column, around from the last item to the first.
  private pickInColumn(delta: 1 | -1): void {
    const column = this.keyboardColumn$$() ?? PickerColumn.Activities;
    const items = this.columnItems(column);
    if (items.length === 0) return;
    const index = items.findIndex((item) => item.id === this.pickedIdIn(column));
    const nextIndex = index < 0 ? (delta > 0 ? 0 : items.length - 1) : (index + delta + items.length) % items.length;
    const next = items[nextIndex];
    if (!next) return;
    this.keyboardColumn$$.set(column);
    this.pick(column, next.id);
  }

  // Into the next column on its first item (or the one already picked there), or back out.
  private switchColumn(direction: 1 | -1): void {
    const column = this.keyboardColumn$$();
    if (column === null) return;
    if (column + direction < PickerColumn.Activities || column + direction > PickerColumn.Backgrounds) return;
    const next = (column + direction) as PickerColumn;
    const [firstItem] = this.columnItems(next);
    if (!firstItem) return;
    this.keyboardColumn$$.set(next);
    if (direction < 0) {
      if (column === PickerColumn.Variants) this.targetVariant(null);
      if (column === PickerColumn.Backgrounds) this.keyboardBackgroundId$$.set(null);
      return;
    }
    const isPickedThere = this.columnItems(next).some((item) => item.id === this.pickedIdIn(next));
    if (!isPickedThere) this.pick(next, firstItem.id);
  }

  private confirmPicked(): void {
    const column = this.keyboardColumn$$();
    if (column === PickerColumn.Activities) {
      const activity = this.activities$$().find((candidate) => candidate.id === this.openActivityId$$());
      if (activity) this.onActivityClick(activity);
    } else if (column === PickerColumn.Variants) {
      const variant = this.backgroundTarget$$();
      if (variant) this.onVariantClick(variant);
    } else if (column === PickerColumn.Backgrounds) {
      // Saves the picked background as it is, the entry's current one too: unlike a click, Enter
      // doesn't toggle it off — the way to drop it is back to the variant and Enter there.
      const variant = this.backgroundTarget$$();
      const backgroundId = this.keyboardBackgroundId$$();
      if (variant && backgroundId !== null) this.confirm({ variantId: variant.id, backgroundVariantId: backgroundId });
    }
  }

  private columnItems(column: PickerColumn): { id: number }[] {
    switch (column) {
      case PickerColumn.Activities:
        return this.activities$$();
      case PickerColumn.Variants:
        return this.variants$$();
      case PickerColumn.Backgrounds:
        return this.backgrounds$$();
    }
  }

  private pickedIdIn(column: PickerColumn): number | null {
    switch (column) {
      case PickerColumn.Activities:
        return this.openActivityId$$();
      case PickerColumn.Variants:
        return this.backgroundTarget$$()?.id ?? null;
      case PickerColumn.Backgrounds:
        return this.keyboardBackgroundId$$();
    }
  }

  private pick(column: PickerColumn, id: number): void {
    if (column === PickerColumn.Activities) {
      this.openActivity(id);
    } else if (column === PickerColumn.Variants) {
      this.targetVariant(this.variants$$().find((variant) => variant.id === id) ?? null);
    } else {
      this.keyboardBackgroundId$$.set(id);
    }
    this.scrollPickedIntoView(column);
  }

  // A long column scrolls inside the panel: the picked item is kept in sight.
  private scrollPickedIntoView(column: PickerColumn): void {
    afterNextRender(
      () => {
        const columnEl = this.panelElem()?.nativeElement.querySelectorAll<HTMLElement>(':scope > .picker-column')[column];
        const item = columnEl?.querySelector('.picker-item.open');
        if (!columnEl || !item) return;
        const columnRect = columnEl.getBoundingClientRect();
        const itemRect = item.getBoundingClientRect();
        if (itemRect.top < columnRect.top) {
          columnEl.scrollTop += itemRect.top - columnRect.top;
        } else if (itemRect.bottom > columnRect.bottom) {
          columnEl.scrollTop += itemRect.bottom - columnRect.bottom;
        }
      },
      { injector: this.injector },
    );
  }

  //                                                               ~~~ HIGHLIGHT ~~~

  protected isActivityOpen(activityId: number): boolean {
    return this.openActivityId$$() === activityId;
  }

  protected isVariantTargeted(variant: TimeVariant): boolean {
    return this.backgroundTarget$$()?.id === variant.id;
  }

  // The edited entry's current choice in each column.
  protected isInitialActivity(activityId: number): boolean {
    return this.initialVariant$$()?.activityId === activityId;
  }

  protected isInitialVariant(variantId: number): boolean {
    return this.initialSelectionInput()?.variantId === variantId;
  }

  protected isInitialBackground(variantId: number): boolean {
    return this.initialSelectionInput()?.backgroundVariantId === variantId;
  }

  protected close(): void {
    this.closeOutput.emit();
  }

  private confirm(selection: TimeEntrySelection): void {
    this.confirmOutput.emit(selection);
  }

  private backgroundsFor(variant: TimeVariant): TimeVariant[] {
    return this.allBackgrounds$$().filter((background) => background.id !== variant.id);
  }

  private activeVariantsOf(activityId: number): TimeVariant[] {
    const variants = this.timeCatalogueService.variantsByActivityId$$().get(activityId) ?? [];
    return variants.filter((variant) => !variant.isArchived);
  }

  private rankedVariantsOf(activityId: number): TimeVariant[] {
    return this.timeChoiceRankingService.rank(this.activeVariantsOf(activityId), ChoiceKind.Variant, this.hourInput());
  }

  // Drops below the block; flips above it only if it doesn't fit below. Either way the block stays
  // in sight, unless the panel is taller than the room on both sides.
  private placeVertically(height: number): void {
    const { top, bottom } = this.anchorInput();
    const fitsBelow = bottom + height + VIEWPORT_MARGIN_PX <= window.innerHeight;
    this.fixedTop$$.set(fitsBelow ? bottom : Math.max(VIEWPORT_MARGIN_PX, top - height));
  }
}
