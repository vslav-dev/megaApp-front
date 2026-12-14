import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TimeEntry, TimeVariant } from '@app/shared/time-types';
import { ChoiceKind, TimeChoiceRankingService } from './time-choice-ranking.service';
import { TimeCatalogueService } from './time-catalogue.service';
import { TimeEntriesService } from './time-entries.service';

function variant(id: number, name: string): TimeVariant {
  return { id, activityId: 1, name, isBackground: false, isArchived: false, createdAt: '', updatedAt: '' };
}

function entry(variantId: number, startAt: string, backgroundVariantId: number | null = null): TimeEntry {
  return { id: 0, variantId, backgroundVariantId, startAt, endAt: startAt, createdAt: '', updatedAt: '' };
}

const sleep = variant(1, 'Sleep');
const work = variant(2, 'Work');
const game = variant(3, 'Game');
const unused = variant(4, 'Aaa unused');

function setup(entries: TimeEntry[]): TimeChoiceRankingService {
  TestBed.configureTestingModule({
    providers: [
      { provide: TimeEntriesService, useValue: { entries$$: signal(entries) } },
      {
        provide: TimeCatalogueService,
        useValue: { variantById$$: signal(new Map([sleep, work, game, unused].map((item) => [item.id, item]))) },
      },
    ],
  });
  return TestBed.inject(TimeChoiceRankingService);
}

const names = (items: TimeVariant[]) => items.map((item) => item.name);

describe('TimeChoiceRankingService.rank', () => {
  it('puts what is usually done at the slot hour first', () => {
    const service = setup([
      entry(sleep.id, '2026-12-10T02:00:00'),
      entry(sleep.id, '2026-12-11T02:00:00'),
      entry(work.id, '2026-12-10T14:00:00'),
    ]);

    expect(names(service.rank([work, sleep], ChoiceKind.Variant, 1))).toEqual(['Sleep', 'Work']);
    expect(names(service.rank([work, sleep], ChoiceKind.Variant, 15))).toEqual(['Work', 'Sleep']);
  });

  it('lets recent use outweigh much older use', () => {
    const old = Array.from({ length: 4 }, (_, day) => entry(work.id, `2026-0${day + 1}-01T20:00:00`));
    const service = setup([...old, entry(game.id, '2026-12-01T20:00:00'), entry(game.id, '2026-12-02T20:00:00')]);

    expect(names(service.rank([work, game], ChoiceKind.Variant, 20))).toEqual(['Game', 'Work']);
  });

  it('ranks backgrounds by their use as a background only', () => {
    const service = setup([entry(game.id, '2026-12-01T20:00:00', work.id), entry(sleep.id, '2026-12-02T20:00:00')]);

    expect(names(service.rank([sleep, work], ChoiceKind.Background, 20))).toEqual(['Work', 'Sleep']);
  });

  it('puts never-used items last, by name', () => {
    const service = setup([entry(game.id, '2026-12-01T20:00:00')]);

    expect(names(service.rank([unused, work, game], ChoiceKind.Variant, 3))).toEqual(['Game', 'Aaa unused', 'Work']);
  });
});
