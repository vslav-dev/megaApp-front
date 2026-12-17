import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SettingsService } from '@app/services/settings.service';
import { SettingsChapterNames } from '@app/shared/types';

export function isChapterSelected(chapter: Exclude<SettingsChapterNames, ''>): CanActivateFn {
  return async () => {
    const router = inject(Router);
    const settingsService = inject(SettingsService);
    await settingsService.ensureReady();

    return settingsService.settings$$()[chapter] ? true : router.createUrlTree(['/settings']);
  };
}
