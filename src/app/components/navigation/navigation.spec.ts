import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '@app/services/auth.service';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { SettingsService } from '@app/services/settings.service';
import { Navigation } from './navigation';

@Component({ template: '' })
class SectionPage {}

async function setup() {
  const authenticated$$ = signal(true);
  const admin$$ = signal(true);
  const settings$$ = signal({ selectedChapterFood: true, selectedChapterMoney: true, selectedChapterTime: true });
  const compact$$ = signal(false);

  TestBed.configureTestingModule({
    providers: [
      provideRouter(['food', 'money', 'time', 'metrics', 'settings'].map((path) => ({ path, component: SectionPage }))),
      { provide: AuthService, useValue: { isAuthenticated$$: authenticated$$, isAdmin$$: admin$$ } },
      { provide: DeviceInfoService, useValue: { isCompact$$: compact$$ } },
      { provide: SettingsService, useValue: { settings$$ } },
      { provide: I18nService, useValue: { t$$: () => ({ nav: {} }) } },
    ],
  }).overrideTemplate(Navigation, '<input value="250" />');

  const fixture = TestBed.createComponent(Navigation);
  fixture.detectChanges();
  const router = TestBed.inject(Router);
  await router.navigateByUrl('/food?day=17#/money');

  const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
  input.focus();
  input.setSelectionRange(1, 2);
  const navigate = vi.spyOn(router, 'navigateByUrl');
  return { fixture, router, input, navigate, authenticated$$, admin$$, settings$$, compact$$ };
}

function press(input: HTMLInputElement, code: string, key: string, options: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { code, key, altKey: true, bubbles: true, cancelable: true, ...options });
  input.dispatchEvent(event);
  return event;
}

describe('Navigation shortcuts', () => {
  it('consumes the current section shortcut and its repeats while preserving the URL and selection', async () => {
    const { input, navigate, router } = await setup();

    expect(press(input, 'Digit1', '¡').defaultPrevented).toBe(true);
    expect(press(input, 'Digit1', '¡', { repeat: true }).defaultPrevented).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
    expect(router.url).toBe('/food?day=17#/money');
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('250');
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 2]);
  });

  it.each([
    ['Digit1', '¡', '/food'],
    ['Digit2', '™', '/money'],
    ['Digit3', '£', '/time'],
    ['Digit4', '¢', '/metrics'],
    ['Digit0', 'º', '/settings'],
  ])('opens %s by physical key and consumes repeats', async (code, key, url) => {
    const { fixture, input, navigate, router } = await setup();
    if (url === '/food') await router.navigateByUrl('/money');
    navigate.mockClear();

    expect(press(input, code, key).defaultPrevented).toBe(true);
    expect(press(input, code, key, { repeat: true }).defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(url);
    expect(router.url).toBe(url);
  });

  it('consumes the reserved key and keeps unavailable sections closed', async () => {
    const { input, navigate, admin$$, settings$$ } = await setup();
    admin$$.set(false);
    settings$$.update((settings) => ({ ...settings, selectedChapterMoney: false }));

    expect(press(input, 'Digit5', '∞').defaultPrevented).toBe(true);
    expect(press(input, 'Digit4', '¢').defaultPrevented).toBe(true);
    expect(press(input, 'Digit2', '™').defaultPrevented).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves browser tab shortcuts, plain digits and guest input alone', async () => {
    const { input, navigate, authenticated$$ } = await setup();

    expect(press(input, 'Digit1', '1', { altKey: false, metaKey: true }).defaultPrevented).toBe(false);
    expect(press(input, 'Digit1', '1', { altKey: false }).defaultPrevented).toBe(false);
    authenticated$$.set(false);
    expect(press(input, 'Digit2', '™').defaultPrevented).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('stays off in the mobile view, where the menu is hidden', async () => {
    const { input, navigate, compact$$ } = await setup();
    compact$$.set(true);

    expect(press(input, 'Digit2', '™').defaultPrevented).toBe(false);
    expect(press(input, 'Digit5', '∞').defaultPrevented).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});
