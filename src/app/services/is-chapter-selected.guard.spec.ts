import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { SettingsService } from '@app/services/settings.service';
import { isChapterSelected } from './is-chapter-selected.guard';

describe('isChapterSelected', () => {
  async function run(selectedChapterMoney: boolean): Promise<unknown> {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SettingsService,
          useValue: { ensureReady: async () => undefined, settings$$: signal({ selectedChapterMoney }) },
        },
      ],
    });
    const guard = isChapterSelected('selectedChapterMoney');
    return TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url: '/money?tab=1' } as RouterStateSnapshot),
    );
  }

  it('lets a selected chapter open', async () => {
    expect(await run(true)).toBe(true);
  });

  it('sends a hidden chapter to the settings', async () => {
    const result = await run(false);
    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/settings');
  });
});
