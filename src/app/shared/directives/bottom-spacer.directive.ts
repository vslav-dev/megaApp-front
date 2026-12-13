import { Directive, inject } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';

// Empty room below a screen's content in the compact layout: the last rows can be scrolled up past
// the FAB stack and away from the bottom edge of the screen.
@Directive({
  selector: '[bottomSpacer]',
  host: {
    class: 'h-[50vh]',
    '[class.hidden]': '!deviceInfoService.isCompact$$()',
  },
})
export class BottomSpacerDirective {
  protected readonly deviceInfoService = inject(DeviceInfoService);
}
