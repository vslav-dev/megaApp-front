import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DeviceInfoService } from '@app/services/device-info.service';
import { isSwipeSettledOpen, SwipeRow } from '@app/shared/components/swipe-row/swipe-row';

describe('isSwipeSettledOpen', () => {
  const actionsWidthPx = 100;

  it.each([
    { name: 'slow drag past the threshold opens', offset: -60, speed: -0.1, expected: true },
    { name: 'slow drag short of the threshold springs back', offset: -30, speed: -0.1, expected: false },
    { name: 'quick flick left opens however short', offset: -15, speed: -0.5, expected: true },
    { name: 'quick flick right closes however far open', offset: -90, speed: 0.5, expected: false },
    { name: 'slow drag back from open past the threshold stays open', offset: -70, speed: 0.1, expected: true },
    { name: 'released at rest stays closed', offset: 0, speed: 0, expected: false },
  ])('$name', ({ offset, speed, expected }) => {
    expect(isSwipeSettledOpen(offset, actionsWidthPx, speed)).toBe(expected);
  });
});

describe('SwipeRow', () => {
  it.each([
    { name: 'a row with an action answers a swipe', actionCount: 1, isAnswered: true },
    { name: 'a row without actions ignores it', actionCount: 0, isAnswered: false },
  ])('$name', ({ actionCount, isAnswered }) => {
    TestBed.configureTestingModule({
      providers: [{ provide: DeviceInfoService, useValue: { isTouch$$: signal(true) } }],
    });
    const fixture = TestBed.createComponent(SwipeRow);
    fixture.detectChanges();
    const openChange = vi.fn();
    fixture.componentInstance.openChangeOutput.subscribe(openChange);

    const row = fixture.nativeElement as HTMLElement;
    const actions = Array.from({ length: actionCount }, () => document.createElement('button'));
    row.querySelector('.swipe-row-actions')!.append(...actions);
    const content = row.querySelector<HTMLElement>('.swipe-row-content')!;
    // The test DOM has neither pointer capture nor PointerEvent.
    content.setPointerCapture = vi.fn();
    const touch = (type: string, clientX: number): Event =>
      Object.assign(new MouseEvent(type, { bubbles: true, clientX }), { pointerId: 1, pointerType: 'touch' });
    content.dispatchEvent(touch('pointerdown', 100));
    content.dispatchEvent(touch('pointermove', 40));

    expect(openChange.mock.calls).toEqual(isAnswered ? [[true]] : []);
  });
});
