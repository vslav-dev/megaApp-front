import { Directive, input } from '@angular/core';
import { HolidayAnchor } from '@app/holidays/core/theme';

// Marks a place that a holiday theme can decorate. The mark itself does nothing: the stage measures
// the element, and a theme's styles select it by the attribute.
@Directive({
  selector: '[holidayAnchor]',
  host: { '[attr.data-holiday-anchor]': 'holidayAnchor()' },
})
export class HolidayAnchorDirective {
  public readonly holidayAnchor = input.required<HolidayAnchor>();
}

export function findHolidayAnchor(anchor: HolidayAnchor): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-holiday-anchor='${anchor}']`);
  if (!element) throw new Error(`Holiday anchor is not on the screen: ${anchor}`);
  return element;
}
