import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { ChoiceKind, TimeChoiceRankingService } from '@app/services/time/time-choice-ranking.service';
import { TimeActivity, TimeEntrySelection, TimeVariant } from '@app/shared/time-types';
import { VTopLayerDirective } from '@ui-kit/directives/top-layer.directive';

const VIEWPORT_MARGIN_PX = 8;

// Three columns: activities → the hovered activity's variants → backgrounds for the hovered
// variant. Hovering opens the next column; a click on a variant or a background saves at once.
// Every column is ranked by TimeChoiceRankingService for the slot's hour of day.
// A click on an activity saves its first variant — the likeliest one, at the top of the second
// column. On touch, where there is no hover, the first tap on an item that has a next
// column opens it and the second tap saves.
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
  public readonly xInput = input.required<number>();
  public readonly yInput = input.required<number>();
  // Hour of day (0–23) the slot starts at: what is usually done then goes first in each column.
  public readonly hourInput = input.required<number>();
  // Edit mode: the entry's current selection, highlighted and opened. Create mode: null.
  public readonly initialSelectionInput = input<TimeEntrySelection | null>(null);

  public readonly confirmOutput = output<TimeEntrySelection>();
  public readonly closeOutput = output<void>();

  private readonly activitiesColumnElem = viewChild<ElementRef<HTMLElement>>('activitiesColumnElem');
  private readonly variantsSizerElem = viewChild<ElementRef<HTMLElement>>('variantsSizerElem');
  private readonly backgroundsSizerElem = viewChild<ElementRef<HTMLElement>>('backgroundsSizerElem');

  private readonly timeCatalogueService = inject(TimeCatalogueService);
  private readonly timeChoiceRankingService = inject(TimeChoiceRankingService);
  protected readonly t$$ = inject(I18nService).t$$;

  protected readonly openActivityId$$ = signal<number | null>(null);
  // The variant a background would be added to.
  protected readonly backgroundTarget$$ = signal<TimeVariant | null>(null);
  protected readonly isPositioned$$ = signal(false);
  protected readonly fixedTop$$ = signal(0);
  // Like a cascading menu: the activities column stays at the click point for good, and the next
  // columns open to the right — unless the widest they can get (measured once on open) would not
  // fit there; then they open mirrored to the left (backgrounds, variants, activities). The panel
  // is pinned by the edge at the click, so it only ever grows away from it.
  protected readonly opensLeft$$ = signal(false);
  // Until measured: every active variant and every background in hidden columns, for their widest.
  protected readonly isMeasuring$$ = signal(true);
  protected readonly allActiveVariants$$ = computed(() =>
    this.timeCatalogueService.variants$$().filter((variant) => !variant.isArchived),
  );
  protected readonly fixedLeft$$ = computed(() =>
    this.opensLeft$$() ? null : Math.max(this.xInput(), VIEWPORT_MARGIN_PX),
  );
  protected readonly fixedRight$$ = computed(() =>
    this.opensLeft$$() ? Math.max(window.innerWidth - this.xInput(), VIEWPORT_MARGIN_PX) : null,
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
      this.opensLeft$$.set(this.xInput() + widestPx + VIEWPORT_MARGIN_PX > window.innerWidth);
      this.isMeasuring$$.set(false);
      this.isPositioned$$.set(true);
    });
  }

  public ngOnInit(): void {
    const initial = this.initialVariant$$();
    if (!initial) return;
    this.openActivityId$$.set(initial.activityId);
    this.backgroundTarget$$.set(initial);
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
    this.backgroundTarget$$.set(null);
  }

  //                                                                ~~~ VARIANTS ~~~

  protected onVariantPointerEnter(event: PointerEvent, variant: TimeVariant): void {
    if (event.pointerType === 'mouse') this.backgroundTarget$$.set(variant);
  }

  protected onVariantClick(variant: TimeVariant): void {
    if (this.backgroundsFor(variant).length > 0 && this.backgroundTarget$$()?.id !== variant.id) {
      this.backgroundTarget$$.set(variant);
      return;
    }
    this.confirm({ variantId: variant.id, backgroundVariantId: null });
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

  // Prefers dropping below the click point; flips above only if it doesn't fit below.
  private placeVertically(height: number): void {
    const fitsBelow = this.yInput() + height + VIEWPORT_MARGIN_PX <= window.innerHeight;
    this.fixedTop$$.set(fitsBelow ? this.yInput() : Math.max(VIEWPORT_MARGIN_PX, this.yInput() - height));
  }
}
