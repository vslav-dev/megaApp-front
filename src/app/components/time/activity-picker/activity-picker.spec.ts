import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { TimeEntriesService } from '@app/services/time/time-entries.service';
import { TimeActivity, TimeEntrySelection, TimeVariant } from '@app/shared/time-types';
import { ActivityPicker, PickerAnchor } from './activity-picker';

function activity(id: number, name: string): TimeActivity {
  return { id, name, color: '#336699', isArchived: false, createdAt: '', updatedAt: '' };
}

function variant(id: number, activityId: number, name: string, isBackground = false): TimeVariant {
  return { id, activityId, name, isBackground, isArchived: false, createdAt: '', updatedAt: '' };
}

const game = activity(1, 'Game');
const media = activity(2, 'Media');
const meal = activity(3, 'Meal');
const empty = activity(4, 'Empty');
const ats = variant(10, game.id, 'ATS');
const terraria = variant(11, game.id, 'Terraria');
const youtube = variant(20, media.id, 'Youtube', true);
const reddit = variant(21, media.id, 'Reddit');
const mealVariant = variant(30, meal.id, 'Meal');
const allVariants = [ats, terraria, youtube, reddit, mealVariant];

function setup(
  initialSelection: TimeEntrySelection | null = null,
  anchor: PickerAnchor = { left: 10, right: 60, top: 10, bottom: 30 },
) {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: TimeCatalogueService,
        useValue: {
          activities$$: signal([game, media, meal, empty]),
          variants$$: signal(allVariants),
          variantById$$: signal(new Map(allVariants.map((item) => [item.id, item]))),
          variantsByActivityId$$: signal(
            new Map([
              [game.id, [ats, terraria]],
              [media.id, [youtube, reddit]],
              [meal.id, [mealVariant]],
            ]),
          ),
          backgroundVariants$$: signal([youtube]),
        },
      },
      { provide: TimeEntriesService, useValue: { entries$$: signal([]) } },
    ],
  });

  const fixture = TestBed.createComponent(ActivityPicker);
  fixture.componentRef.setInput('anchorInput', anchor);
  fixture.componentRef.setInput('hourInput', 12);
  fixture.componentRef.setInput('initialSelectionInput', initialSelection);
  const confirmed: TimeEntrySelection[] = [];
  fixture.componentInstance.confirmOutput.subscribe((selection) => confirmed.push(selection));
  fixture.detectChanges();
  return { fixture, confirmed };
}

function column(fixture: ComponentFixture<ActivityPicker>, index: number): HTMLElement {
  return fixture.nativeElement.querySelectorAll('.picker-column')[index];
}

function item(fixture: ComponentFixture<ActivityPicker>, columnIndex: number, text: string): HTMLButtonElement {
  const items = [...column(fixture, columnIndex).querySelectorAll<HTMLButtonElement>('.picker-item')];
  const found = items.find((candidate) => candidate.textContent?.trim().endsWith(text));
  if (!found) throw new Error(`no "${text}" in column ${columnIndex}`);
  return found;
}

function hover(fixture: ComponentFixture<ActivityPicker>, element: HTMLElement): void {
  element.dispatchEvent(Object.assign(new MouseEvent('pointerenter'), { pointerType: 'mouse' }));
  fixture.detectChanges();
}

function click(fixture: ComponentFixture<ActivityPicker>, element: HTMLElement): void {
  element.click();
  fixture.detectChanges();
}

function isBackgroundColumnShown(fixture: ComponentFixture<ActivityPicker>): boolean {
  return fixture.nativeElement.querySelector('.picker-backgrounds') !== null;
}

describe('ActivityPicker positioning', () => {
  it.each([
    { opensLeft: false, left: 10, right: 60 },
    { opensLeft: true, left: window.innerWidth - 4, right: window.innerWidth - 1 },
  ])('keeps its anchor while columns change (opensLeft=$opensLeft)', ({ opensLeft, left, right }) => {
    const { fixture } = setup(null, { left, right, top: 10, bottom: 30 });
    fixture.detectChanges();
    const panel: HTMLElement = fixture.nativeElement.querySelector('.picker-panel');
    const anchor = opensLeft ? right : left;
    expect(panel.classList.contains('opens-left')).toBe(opensLeft);
    expect(panel.style.getPropertyValue('--picker-anchor-x')).toBe(anchor + 'px');
    hover(fixture, item(fixture, 0, 'Media'));
    hover(fixture, item(fixture, 1, 'Reddit'));
    hover(fixture, item(fixture, 0, 'Meal'));
    hover(fixture, item(fixture, 0, 'Game'));
    expect(panel.classList.contains('opens-left')).toBe(opensLeft);
    expect(panel.style.getPropertyValue('--picker-anchor-x')).toBe(anchor + 'px');
  });
});

describe('ActivityPicker with a mouse', () => {
  it('opens columns on hover and saves variant and background on one click', () => {
    const { fixture, confirmed } = setup();

    hover(fixture, item(fixture, 0, 'Game'));
    expect(column(fixture, 1).textContent).toContain('ATS');
    expect(isBackgroundColumnShown(fixture)).toBe(false);

    hover(fixture, item(fixture, 1, 'ATS'));
    expect(isBackgroundColumnShown(fixture)).toBe(true);

    click(fixture, item(fixture, 2, 'Youtube'));
    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: youtube.id }]);
  });

  it('saves a variant without a background on its click', () => {
    const { fixture, confirmed } = setup();

    hover(fixture, item(fixture, 0, 'Game'));
    hover(fixture, item(fixture, 1, 'ATS'));
    click(fixture, item(fixture, 1, 'ATS'));

    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: null }]);
  });

  it('saves the first variant of the list on a click on its activity', () => {
    const { fixture, confirmed } = setup();

    hover(fixture, item(fixture, 0, 'Game'));
    click(fixture, item(fixture, 0, 'Game'));

    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: null }]);
  });

  it('saves the only variant on a click on its activity', () => {
    const { fixture, confirmed } = setup();

    hover(fixture, item(fixture, 0, 'Meal'));
    click(fixture, item(fixture, 0, 'Meal'));

    expect(confirmed).toEqual([{ variantId: mealVariant.id, backgroundVariantId: null }]);
  });

  it('offers a background of the same activity, but never the variant itself', () => {
    const { fixture, confirmed } = setup();

    hover(fixture, item(fixture, 0, 'Media'));
    hover(fixture, item(fixture, 1, 'Youtube'));
    expect(isBackgroundColumnShown(fixture)).toBe(false);

    hover(fixture, item(fixture, 1, 'Reddit'));
    click(fixture, item(fixture, 2, 'Youtube'));
    expect(confirmed).toEqual([{ variantId: reddit.id, backgroundVariantId: youtube.id }]);
  });

  it('leaves out an activity without variants', () => {
    const { fixture } = setup();

    expect(column(fixture, 0).textContent).not.toContain('Empty');
  });
});

describe('ActivityPicker on touch', () => {
  it('opens on the first tap and saves on the second', () => {
    const { fixture, confirmed } = setup();

    click(fixture, item(fixture, 0, 'Game'));
    expect(confirmed).toEqual([]);
    expect(column(fixture, 1).textContent).toContain('ATS');

    click(fixture, item(fixture, 1, 'ATS'));
    expect(confirmed).toEqual([]);
    expect(isBackgroundColumnShown(fixture)).toBe(true);

    click(fixture, item(fixture, 1, 'ATS'));
    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: null }]);
  });
});

describe('ActivityPicker editing an entry', () => {
  it('opens the entry choice and marks it as current', () => {
    const { fixture } = setup({ variantId: ats.id, backgroundVariantId: youtube.id });

    expect(item(fixture, 0, 'Game').classList.contains('current')).toBe(true);
    expect(item(fixture, 1, 'ATS').classList.contains('current')).toBe(true);
    expect(isBackgroundColumnShown(fixture)).toBe(true);
    expect(item(fixture, 2, 'Youtube').classList.contains('current')).toBe(true);
  });

  it('takes the current background off on its click', () => {
    const { fixture, confirmed } = setup({ variantId: ats.id, backgroundVariantId: youtube.id });

    click(fixture, item(fixture, 2, 'Youtube'));

    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: null }]);
  });

  it('keeps the background when it goes to another variant', () => {
    const { fixture, confirmed } = setup({ variantId: ats.id, backgroundVariantId: youtube.id });

    hover(fixture, item(fixture, 1, 'Terraria'));
    click(fixture, item(fixture, 2, 'Youtube'));

    expect(confirmed).toEqual([{ variantId: terraria.id, backgroundVariantId: youtube.id }]);
  });
});

function press(fixture: ComponentFixture<ActivityPicker>, code: string): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  fixture.detectChanges();
}

describe('ActivityPicker with the keyboard', () => {
  it('picks the first activity on down, opening its variants', () => {
    const { fixture } = setup();
    press(fixture, 'ArrowDown');
    expect(item(fixture, 0, 'Game').classList.contains('open')).toBe(true);
    expect(column(fixture, 1).textContent).toContain('ATS');
  });

  it('picks the last activity on up', () => {
    const { fixture } = setup();
    press(fixture, 'ArrowUp');
    // With no history to rank by, the activities go by name: Game, Meal, Media.
    expect(item(fixture, 0, 'Media').classList.contains('open')).toBe(true);
  });

  it('goes into the next columns and saves the picked background on Enter', () => {
    const { fixture, confirmed } = setup();

    press(fixture, 'ArrowDown');
    press(fixture, 'ArrowRight');
    expect(item(fixture, 1, 'ATS').classList.contains('open')).toBe(true);
    expect(isBackgroundColumnShown(fixture)).toBe(true);

    press(fixture, 'ArrowRight');
    expect(item(fixture, 2, 'Youtube').classList.contains('open')).toBe(true);

    press(fixture, 'Enter');
    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: youtube.id }]);
  });

  it('saves the first variant on Enter on an activity, as a click would', () => {
    const { fixture, confirmed } = setup();
    press(fixture, 'ArrowDown');
    press(fixture, 'Enter');
    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: null }]);
  });

  it('saves the picked variant without a background on Enter', () => {
    const { fixture, confirmed } = setup();
    press(fixture, 'ArrowDown');
    press(fixture, 'ArrowRight');
    press(fixture, 'ArrowDown');
    press(fixture, 'Enter');
    expect(confirmed).toEqual([{ variantId: terraria.id, backgroundVariantId: null }]);
  });

  it('goes back a column and moves there', () => {
    const { fixture } = setup();

    press(fixture, 'ArrowDown');
    press(fixture, 'ArrowRight');
    press(fixture, 'ArrowLeft');
    expect(item(fixture, 1, 'ATS').classList.contains('open')).toBe(false);
    expect(isBackgroundColumnShown(fixture)).toBe(false);
    press(fixture, 'ArrowDown');

    expect(item(fixture, 0, 'Meal').classList.contains('open')).toBe(true);
    expect(column(fixture, 1).textContent).not.toContain('ATS');
  });

  it('clears each departed column when going back from a background', () => {
    const { fixture } = setup();

    press(fixture, 'ArrowDown');
    press(fixture, 'ArrowRight');
    press(fixture, 'ArrowDown');
    press(fixture, 'ArrowRight');
    expect(item(fixture, 2, 'Youtube').classList.contains('open')).toBe(true);

    press(fixture, 'ArrowLeft');
    expect(item(fixture, 2, 'Youtube').classList.contains('open')).toBe(false);
    expect(item(fixture, 1, 'Terraria').classList.contains('open')).toBe(true);

    press(fixture, 'ArrowLeft');
    expect(item(fixture, 1, 'Terraria').classList.contains('open')).toBe(false);
    expect(isBackgroundColumnShown(fixture)).toBe(false);
    expect(item(fixture, 0, 'Game').classList.contains('open')).toBe(true);

    press(fixture, 'ArrowRight');
    expect(item(fixture, 1, 'ATS').classList.contains('open')).toBe(true);
  });

  it('does nothing on Enter before an arrow key', () => {
    const { fixture, confirmed } = setup();
    press(fixture, 'Enter');
    expect(confirmed).toEqual([]);
  });
});

describe('ActivityPicker with the keyboard, editing an entry', () => {
  it('starts on the background and keeps it on Enter', () => {
    const { fixture, confirmed } = setup({ variantId: ats.id, backgroundVariantId: youtube.id });
    expect(item(fixture, 2, 'Youtube').classList.contains('open')).toBe(true);

    press(fixture, 'Enter');
    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: youtube.id }]);
  });

  it('drops the background on going back to the variant and Enter', () => {
    const { fixture, confirmed } = setup({ variantId: ats.id, backgroundVariantId: youtube.id });

    press(fixture, 'ArrowLeft');
    expect(item(fixture, 2, 'Youtube').classList.contains('open')).toBe(false);
    press(fixture, 'Enter');

    expect(confirmed).toEqual([{ variantId: ats.id, backgroundVariantId: null }]);
  });

  it('starts on the variant without a background and moves through the variants', () => {
    const { fixture, confirmed } = setup({ variantId: ats.id, backgroundVariantId: null });

    press(fixture, 'ArrowDown');
    expect(item(fixture, 1, 'Terraria').classList.contains('open')).toBe(true);
    press(fixture, 'Enter');

    expect(confirmed).toEqual([{ variantId: terraria.id, backgroundVariantId: null }]);
  });
});
