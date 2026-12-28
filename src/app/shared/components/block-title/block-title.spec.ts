import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { createI18nFake } from '@app/testing/i18n.fake';
import { BlockTitle } from './block-title';

// A block saved at 300px, with its height settings open.
async function setup() {
  TestBed.configureTestingModule({
    providers: [
      { provide: I18nService, useValue: createI18nFake() },
      { provide: DeviceInfoService, useValue: { isCompact$$: signal(false) } },
    ],
  });
  const fixture = TestBed.createComponent(BlockTitle);
  fixture.componentRef.setInput('titleInput', 'Block');
  fixture.componentRef.setInput('heightPxInput', 300);
  fixture.componentRef.setInput('minHeightPxInput', 120);
  fixture.componentRef.setInput('maxHeightPxInput', 800);
  const previews: number[] = [];
  const saves: number[] = [];
  fixture.componentInstance.previewHeightPxOutput.subscribe((height) => previews.push(height));
  fixture.componentInstance.heightPxOutput.subscribe((height) => saves.push(height));
  await fixture.whenStable();

  const element = fixture.nativeElement as HTMLElement;
  element.querySelector<HTMLButtonElement>('button')!.click();
  await fixture.whenStable();

  const press = async (key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    element.querySelector('.thumb')!.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  return { fixture, element, previews, saves, press };
}

describe('BlockTitle height settings', () => {
  it('previews nothing until the height is changed', async () => {
    const { previews, saves } = await setup();
    expect(previews).toEqual([]);
    expect(saves).toEqual([]);
  });

  it('previews every change without saving it', async () => {
    const { previews, saves, press } = await setup();
    await press('ArrowRight');
    await press('ArrowRight');
    expect(previews).toEqual([301, 302]);
    expect(saves).toEqual([]);
  });

  it('saves the chosen height on Enter and closes', async () => {
    const { element, saves, press } = await setup();
    await press('ArrowRight');
    const enter = await press('Enter');
    expect(saves).toEqual([301]);
    expect(enter.defaultPrevented).toBe(true);
    expect(element.querySelector('dialog')).toBeNull();
  });

  it('shows the saved height again on Escape', async () => {
    const { fixture, element, previews, saves, press } = await setup();
    await press('ArrowRight');
    // The browser turns Escape into the dialog's cancel event.
    element.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(previews).toEqual([301, 300]);
    expect(saves).toEqual([]);
    expect(element.querySelector('dialog')).toBeNull();
  });
});
