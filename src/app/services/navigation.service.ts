import { computed, inject, Service, signal } from '@angular/core';

import { AuthService } from '@app/services/auth.service';
import { I18nService } from '@app/services/i18n.service';
import { RouterService } from '@app/services/router.service';
import { SettingsService } from '@app/services/settings.service';
import { SettingsChapterNames } from '@app/shared/types';
import { IconName } from '@ui-kit/components/v-icon/v-icon';

const MenuPlace = {
  Mobile: 'mobile',
  Desktop: 'desktop',
  Both: 'both',
} as const;

type MenuPlace = (typeof MenuPlace)[keyof typeof MenuPlace];

export const MenuButtonId = {
  Food: 'food',
  Money: 'money',
  Time: 'time',
  Metrics: 'metrics',
  Settings: 'settings',
} as const;

export type MenuButtonId = (typeof MenuButtonId)[keyof typeof MenuButtonId];

interface MenuButtonDefinition {
  id: MenuButtonId;
  place: MenuPlace;
  link: string | string[];
  selected?: boolean;
  chapterSettingName?: SettingsChapterNames;
  adminOnly?: boolean;
  iconName: IconName;
  bgClass?: string;
}

export interface MenuButton extends MenuButtonDefinition {
  label: string;
}

@Service()
export class NavigationService {
  private readonly navbarWidthPx$$ = signal(0);

  public readonly isCollapsed$$ = computed(() => this.settingsService.navbarCollapsed$$());

  public readonly navbarWidth$$ = computed(() => {
    return `${this.navbarWidthPx$$()}px`;
  });

  private readonly buttons: MenuButtonDefinition[] = [
    {
      id: MenuButtonId.Food,
      place: MenuPlace.Both,
      link: '/food',
      chapterSettingName: 'selectedChapterFood',
      iconName: IconName.Restaurant,
      bgClass: 'food-bg',
    },
    {
      id: MenuButtonId.Money,
      place: MenuPlace.Both,
      link: '/money',
      chapterSettingName: 'selectedChapterMoney',
      iconName: IconName.MoneyBag,
      bgClass: 'money-bg',
    },
    {
      id: MenuButtonId.Time,
      place: MenuPlace.Both,
      link: '/time',
      chapterSettingName: 'selectedChapterTime',
      iconName: IconName.WatchScreentime,
      bgClass: 'time-bg',
    },
    {
      id: MenuButtonId.Metrics,
      place: MenuPlace.Both,
      link: '/metrics',
      adminOnly: true,
      iconName: IconName.Monitoring,
      bgClass: 'settings-bg',
    },
    {
      id: MenuButtonId.Settings,
      place: MenuPlace.Both,
      link: '/settings',
      iconName: IconName.Settings,
      bgClass: 'settings-bg',
    },
  ];

  private readonly routerService = inject(RouterService);
  private readonly settingsService = inject(SettingsService);
  private readonly authService = inject(AuthService);
  private readonly i18nService = inject(I18nService);

  public toggleCollapse(): void {
    this.settingsService.navbarCollapsed$$.update((collapsed) => !collapsed);
  }

  public setNavbarWidthPx(width: number): void {
    this.navbarWidthPx$$.set(Math.max(0, Math.ceil(width)));
  }

  // Reads the settings, the admin flag, the language and the current route, so a computed that calls it
  // re-evaluates on any of them — `selected` and `label` are derived here, never stored on the buttons.
  public prepButtons(place: 'mobile' | 'desktop'): MenuButton[] {
    const route = this.routerService.currentRoute$$();
    return this.buttons
      .filter((button) => {
        const chapterName: SettingsChapterNames = button.chapterSettingName as SettingsChapterNames;
        const chapterSelected = chapterName ? this.settingsService.settings$$()[chapterName] : true;
        const adminAllowed = !button.adminOnly || this.authService.isAdmin$$();
        return (button.place === place || button.place === 'both') && chapterSelected && adminAllowed;
      })
      .map((button) => ({
        ...button,
        label: this.i18nService.t$$().nav[button.id],
        selected: this.isLinkActive(button.link, route),
      }));
  }

  private isLinkActive(link: string | string[], route: string): boolean {
    const links = Array.isArray(link) ? link : [link];
    return links.some((item) => item !== '' && route.includes(item));
  }
}
