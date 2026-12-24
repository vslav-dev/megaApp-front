import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { HolidayAnchorDirective } from '@app/holidays/core/holiday-anchor.directive';
import { AuthService } from '@app/services/auth.service';
import { DeviceInfoService } from '@app/services/device-info.service';
import { KeyboardService } from '@app/services/keyboard.service';
import { MenuButtonId, NavigationService } from '@app/services/navigation.service';
import { ANIMATION_DURATION_MS } from '@app/shared/animations';
import { Fab, FAB_NAVIGATION_LAYER, FabTone } from '@app/shared/components/fab/fab';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { DarkSwitch } from '@app/components/settings/dark-switch/dark-switch';
import { map, merge } from 'rxjs';

const SectionShortcuts = {
  Digit1: MenuButtonId.Food,
  Digit2: MenuButtonId.Time,
  Digit3: MenuButtonId.Money,
  Digit4: MenuButtonId.Metrics,
  Digit0: MenuButtonId.Settings,
  Digit5: null,
} as const;

@Component({
  selector: 'navigation',
  templateUrl: './navigation.html',
  styleUrl: './navigation.scss',
  imports: [VButton, VIcon, DarkSwitch, Fab, HolidayAnchorDirective],
})
export class Navigation {
  protected readonly desktopNav = viewChild<ElementRef<HTMLElement>>('desktopNav');
  protected readonly fader = viewChild.required<ElementRef<HTMLElement>>('fader');

  protected readonly Icon = IconName;
  protected readonly MenuButtonId = MenuButtonId;
  protected readonly FabTone = FabTone;
  protected readonly FAB_NAVIGATION_LAYER = FAB_NAVIGATION_LAYER;

  protected readonly isMobileMenuOpen$$ = signal(false);

  protected readonly navigationService = inject(NavigationService);
  protected readonly authService = inject(AuthService);
  protected readonly deviceInfoService = inject(DeviceInfoService);
  private readonly router = inject(Router);

  private resizeObserver: ResizeObserver | null = null;
  private readonly navbarResizeObserverEffect$$ = effect((onCleanup) => {
    const navElement = this.desktopNav()?.nativeElement;
    const isDesktop = this.isDesktop$$();

    if (!isDesktop || !navElement) {
      this.navigationService.setNavbarWidthPx(0);
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
      }
      return;
    }

    if (!this.resizeObserver) {
      this.resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const target = entry.target as HTMLElement;
        this.navigationService.setNavbarWidthPx(target.getBoundingClientRect().width);
      });
    }

    this.resizeObserver.disconnect();
    this.resizeObserver.observe(navElement);
    this.navigationService.setNavbarWidthPx(navElement.getBoundingClientRect().width);

    onCleanup(() => {
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
      }
    });
  });

  protected readonly isDesktop$$ = computed(() => !this.deviceInfoService.isCompact$$());

  protected readonly visibleButtons$$ = computed(() => {
    const place = this.isDesktop$$() ? 'desktop' : 'mobile';
    return this.navigationService.prepButtons(place);
  });

  private readonly keyboardService = inject(KeyboardService);
  private readonly shortcutSubscription = merge(
    ...Object.entries(SectionShortcuts).map(([code, id]) =>
      this.keyboardService
        .shortcut$({
          code,
          altKey: true,
          allowInEditable: true,
          when: () => this.authService.isAuthenticated$$() && this.isDesktop$$(),
        })
        .pipe(map(() => id)),
    ),
  )
    .pipe(takeUntilDestroyed())
    .subscribe((id) => {
      const button = this.visibleButtons$$().find((item) => item.id === id);
      if (!button || button.selected) return;

      this.navigateToLink(button.link);
    });

  protected toggleMenuCollapse(): void {
    this.navigationService.toggleCollapse();
  }

  protected toggleMobileMenu(): void {
    this.isMobileMenuOpen$$.update((value) => !value);
    if (this.isMobileMenuOpen$$()) {
      this.fader().nativeElement.classList.remove('hidden');
    } else {
      setTimeout(() => {
        this.fader().nativeElement.classList.add('hidden');
      }, ANIMATION_DURATION_MS.MEDIUM);
    }
  }

  protected closeMobileMenu(): void {
    this.isMobileMenuOpen$$.set(false);
    setTimeout(() => {
      this.fader().nativeElement.classList.add('hidden');
    }, ANIMATION_DURATION_MS.MEDIUM);
  }

  protected navigateToLink(link: string): void {
    void this.router.navigateByUrl(link);
  }

  protected getCollapseIconName(): IconName {
    return this.navigationService.isCollapsed$$() ? IconName.LeftPanelOpen : IconName.LeftPanelClose;
  }
}
