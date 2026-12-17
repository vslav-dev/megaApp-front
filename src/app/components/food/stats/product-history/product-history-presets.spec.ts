import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FoodAddModalService } from '@app/services/food/food-add-modal.service';
import { FoodProductHistoryStateService } from '@app/services/food/food-product-history-state.service';
import { FoodScreenModeService } from '@app/services/food/food-screen-mode.service';
import { FoodSettingsService, ProductHistoryPreset } from '@app/services/food/food-settings.service';
import { I18nService } from '@app/services/i18n.service';
import { createI18nFake } from '@app/testing/i18n.fake';
import { ProductHistory } from './product-history';

async function setup() {
  const selectedIds$$ = signal<readonly number[]>([390, 27]);
  const activePresetId$$ = signal<string | null>(null);
  const presets$$ = signal<readonly ProductHistoryPreset[]>([]);
  const i18n = createI18nFake();
  const state = {
    selectedIds$$,
    activePresetId$$,
    trackedProducts$$: computed(() => selectedIds$$().map((id) => ({ id, name: String(id) }))),
    hasSelection$$: computed(() => selectedIds$$().length > 0),
    hasUnavailableProducts$$: signal(false),
    isLimitReached$$: signal(false),
    isLoading$$: signal(false),
    error$$: signal(null),
    entries$$: signal([]),
    productById$$: signal(new Map()),
    selectProducts: (ids: readonly number[], presetId: string | null = null) => {
      selectedIds$$.set(ids);
      activePresetId$$.set(presetId);
    },
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: I18nService, useValue: i18n },
      { provide: FoodAddModalService, useValue: {} },
      { provide: FoodScreenModeService, useValue: {} },
      { provide: FoodProductHistoryStateService, useValue: state },
      {
        provide: FoodSettingsService,
        useValue: {
          ready: () => Promise.resolve(),
          productHistoryPresets$$: presets$$,
          setProductHistoryPresets: (presets: readonly ProductHistoryPreset[]) => presets$$.set(presets),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ProductHistory);
  const host: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  function button(label: string, container = host): HTMLButtonElement {
    const match = Array.from(container.querySelectorAll('button')).find(
      (item) => (item.getAttribute('aria-label') ?? item.textContent.trim()) === label,
    );
    if (!match) throw new Error(`Button not found: ${label}`);
    return match;
  }

  function click(label: string, container?: HTMLElement): void {
    button(label, container).click();
    fixture.detectChanges();
  }

  function enterName(value: string): HTMLFormElement {
    const form = host.querySelector('form')!;
    const input = form.querySelector('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    return form;
  }

  return { host, state, presets$$, fixture, button, click, enterName, t: i18n.t$$() };
}

describe('ProductHistoryPresets', () => {
  it('saves, updates, resets, loads in order, and deletes after confirmation', async () => {
    const { host, state, presets$$, fixture, button, click, enterName, t } = await setup();
    const labels = t.food.productHistory;

    click(labels.savePresetAs);
    enterName('  Завтраки  ').dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    expect(presets$$()).toEqual([{ id: expect.any(String), name: 'Завтраки', products: [390, 27] }]);

    state.selectedIds$$.set([27, 390]);
    fixture.detectChanges();
    click(labels.saveNamedPreset('Завтраки'));
    expect(presets$$()[0]?.products).toEqual([27, 390]);

    const resetGroup = button(labels.resetSelection).closest('v-button')?.parentElement;
    expect(resetGroup).toBe(button(t.common.add).closest('v-button')?.parentElement);
    click(labels.resetSelection);
    expect(state.selectedIds$$()).toEqual([]);
    expect(presets$$()).toHaveLength(1);
    expect(resetGroup?.textContent).not.toContain(labels.resetSelection);

    const panel = host.querySelector<HTMLElement>('v-expand')!;
    expect(button(labels.openPresets).getAttribute('aria-expanded')).toBe('false');
    expect(panel.querySelector('ul')?.hasAttribute('inert')).toBe(true);
    click(labels.openPresets);
    expect(button(labels.openPresets).getAttribute('aria-expanded')).toBe('true');
    expect(panel.querySelector('ul')?.hasAttribute('inert')).toBe(false);
    expect(host.querySelector('dialog')).toBeNull();
    const actions = panel.querySelector('v-button-group')!;
    expect(actions.querySelectorAll(':scope > v-button > button')).toHaveLength(2);
    click('Завтраки', panel);
    expect(state.selectedIds$$()).toEqual([27, 390]);
    expect(host.querySelector('v-expand')).toBeNull();

    click(labels.resetSelection);
    click(labels.openPresets);
    click(labels.deleteNamedPreset('Завтраки'));
    const confirmation = host.querySelector('dialog')!;
    expect(confirmation.textContent).toContain(labels.deletePresetConfirm);
    expect(state.selectedIds$$()).toEqual([]);
    expect(presets$$()).toHaveLength(1);
    click(t.common.no, confirmation);
    expect(host.querySelector('dialog')).toBeNull();
    expect(presets$$()).toHaveLength(1);
    click(labels.deleteNamedPreset('Завтраки'));
    click(t.common.yes, host.querySelector('dialog')!);
    expect(host.querySelector('dialog')).toBeNull();
    expect(presets$$()).toEqual([]);
    expect(state.selectedIds$$()).toEqual([]);
    expect(host.querySelector('v-expand')?.textContent).toContain(labels.noPresets);
  });

  it('disables saving a duplicate name', async () => {
    const { host, presets$$, fixture, button, click, enterName, t } = await setup();
    presets$$.set([{ id: 'preset', name: 'Завтраки', products: [13] }]);
    fixture.detectChanges();

    click(t.food.productHistory.savePresetAs);
    enterName('  завтраки ');
    expect(button(t.common.save, host.querySelector('dialog')!).disabled).toBe(true);
    expect(presets$$()).toHaveLength(1);
  });
});
