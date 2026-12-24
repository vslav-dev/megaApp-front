import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FoodCatalogueService } from '@app/services/food/food-catalogue.service';
import { FoodDiaryService } from '@app/services/food/food-diary.service';
import { I18nService } from '@app/services/i18n.service';
import { DiaryEntry, HistoryEntryAction } from '@app/shared/types';
import { createI18nFake } from '@app/testing/i18n.fake';
import { DiaryEntryEditForm } from './diary-entry-edit-form';

const entry: DiaryEntry = {
  id: 42,
  dateISO: '2026-12-24',
  foodCatalogueId: 5,
  foodWeight: 80,
  kcals: 100,
  history: [{ action: HistoryEntryAction.INIT, value: 80 }],
};

function setup() {
  const clearDraftEntryWeight = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: I18nService, useValue: createI18nFake() },
      { provide: FoodCatalogueService, useValue: { catalogue$$: signal({}) } },
      {
        provide: FoodDiaryService,
        useValue: { clearDraftEntryWeight, diaryEntryFocusId$$: signal(null), diaryEntryResetId$$: signal(null) },
      },
    ],
  });
  // Only the class is under test here: the template pulls in half of the ui-kit.
  TestBed.overrideComponent(DiaryEntryEditForm, { set: { template: '', imports: [] } });
  return { fixture: TestBed.createComponent(DiaryEntryEditForm), clearDraftEntryWeight };
}

describe('DiaryEntryEditForm draft cleanup', () => {
  it('is destroyed without an error before it got its entry', () => {
    const { fixture, clearDraftEntryWeight } = setup();

    expect(() => fixture.destroy()).not.toThrow();
    expect(clearDraftEntryWeight).not.toHaveBeenCalled();
  });

  it('clears the draft of its entry when destroyed', () => {
    const { fixture, clearDraftEntryWeight } = setup();
    fixture.componentRef.setInput('diaryEntryInput', entry);
    fixture.detectChanges();
    expect(clearDraftEntryWeight).not.toHaveBeenCalled();

    fixture.destroy();

    expect(clearDraftEntryWeight).toHaveBeenCalledExactlyOnceWith(42);
  });
});
