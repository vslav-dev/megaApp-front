import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HolidayService } from '@app/holidays/core/holiday.service';
import { HolidayMessage } from './holiday-message';

interface Texts {
  message?: string | null;
  ownText?: string | null;
}

function setup({ message = 'Happy holiday!', ownText = '47%' }: Texts = {}) {
  const dayCardMessage$$ = signal(message);
  TestBed.configureTestingModule({
    providers: [{ provide: HolidayService, useValue: { dayCardMessage$$ } }],
  });
  const fixture = TestBed.createComponent(HolidayMessage);
  fixture.componentRef.setInput('ownTextInput', ownText);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const wait = (ms: number): void => {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  };
  const setInput = (name: string, value: unknown): void => {
    fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
  };
  const setMessage = (text: string | null): void => {
    dayCardMessage$$.set(text);
    fixture.detectChanges();
  };
  const isMessageShown = (): boolean => host.querySelector('.own')?.classList.contains('away') ?? false;
  return { host, wait, setInput, setMessage, isMessageShown };
}

describe('HolidayMessage', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('takes turns with the own text', () => {
    const { wait, isMessageShown } = setup();
    expect(isMessageShown()).toBe(false);
    wait(5000);
    expect(isMessageShown()).toBe(true);
    wait(5000);
    expect(isMessageShown()).toBe(false);
  });

  it('gives way at once when the own text changes', () => {
    const { wait, setInput, isMessageShown } = setup();
    wait(5000);
    setInput('ownTextInput', '52%');
    expect(isMessageShown()).toBe(false);
    wait(4999);
    expect(isMessageShown()).toBe(false);
  });

  it('keeps its turn when the message changes', () => {
    const { host, wait, setMessage, isMessageShown } = setup({ message: '2 minutes left' });
    wait(7000);
    setMessage('1 minute left');
    expect(isMessageShown()).toBe(true);
    expect(host.querySelector('.message')?.textContent).toBe('1 minute left');
    wait(2999);
    expect(isMessageShown()).toBe(true);
    wait(1);
    expect(isMessageShown()).toBe(false);
  });

  it('keeps the own text while it is pinned', () => {
    const { wait, setInput, isMessageShown } = setup();
    wait(5000);
    setInput('isOwnTextPinnedInput', true);
    expect(isMessageShown()).toBe(false);
    wait(20_000);
    expect(isMessageShown()).toBe(false);
  });

  it('stays alone when there is no own text', () => {
    const { wait, isMessageShown } = setup({ ownText: null });
    expect(isMessageShown()).toBe(true);
    wait(5000);
    expect(isMessageShown()).toBe(true);
  });

  it('shows only the own text without a holiday', () => {
    const { host, wait, isMessageShown } = setup({ message: null });
    wait(5000);
    expect(isMessageShown()).toBe(false);
    expect(host.querySelector('.message')).toBeNull();
  });

  it('does not take turns when the system asks to reduce motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { wait, isMessageShown } = setup();
    wait(5000);
    expect(isMessageShown()).toBe(false);
  });
});
