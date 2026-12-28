import { Component, inject, input, output, signal } from '@angular/core';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { VModal } from '@ui-kit/components/v-modal/v-modal';
import { VSlider } from '@ui-kit/components/v-slider/v-slider';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';

// Block title with a settings button revealed on hover; the button opens a block height editor.
// The compact layout has no settable block heights (charts are hidden, lists follow the page), so no button.
@Component({
  selector: 'block-title',
  templateUrl: './block-title.html',
  imports: [VButton, VIcon, VModal, VSlider],
})
export class BlockTitle {
  public readonly titleInput = input.required<string>();
  // The saved height.
  public readonly heightPxInput = input.required<number>();
  public readonly minHeightPxInput = input.required<number>();
  public readonly maxHeightPxInput = input.required<number>();

  // The height to save.
  public readonly heightPxOutput = output<number>();
  // The height to show while it is being chosen; on cancel, the saved one again.
  public readonly previewHeightPxOutput = output<number>();

  protected readonly deviceInfoService = inject(DeviceInfoService);
  protected readonly t$$ = inject(I18nService).t$$;
  protected readonly Icon = IconName;
  protected readonly isModalOpen$$ = signal(false);
  protected readonly draftHeightPx$$ = signal(0);

  protected openSettings(): void {
    this.draftHeightPx$$.set(this.heightPxInput());
    this.isModalOpen$$.set(true);
  }

  // The slider emits fractional values while dragging; heights are whole pixels.
  protected onSliderChange(value: number): void {
    this.draftHeightPx$$.set(Math.round(value));
    this.previewHeightPxOutput.emit(this.draftHeightPx$$());
  }

  // The key is consumed here: closing the modal returns focus to the settings button, and the same
  // press would open it again.
  protected onSliderEnter(event: Event): void {
    event.preventDefault();
    this.save();
  }

  protected save(): void {
    this.heightPxOutput.emit(this.draftHeightPx$$());
    this.isModalOpen$$.set(false);
  }

  protected cancel(): void {
    this.previewHeightPxOutput.emit(this.heightPxInput());
    this.isModalOpen$$.set(false);
  }
}
