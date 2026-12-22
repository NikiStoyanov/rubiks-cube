import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { type AppPage } from './core/models/cube.models';
import { LanguageService } from './core/i18n/language.service';
import { CubeStateService } from './core/services/cube-state.service';
import { ToastService } from './core/services/toast.service';
import { KeyboardShortcutsService } from './core/services/keyboard-shortcuts.service';
import { AppHeaderComponent } from './layout/app-header/app-header.component';
import { AppFooterComponent } from './layout/app-footer/app-footer.component';
import { CubeViewportComponent } from './layout/cube-stage/cube-viewport/cube-viewport.component';

/**
 * Root application shell orchestrating routing synchronization, global keyboard shortcuts,
 * and persistent 3D/2D cube stage layout composition.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AppHeaderComponent, AppFooterComponent, CubeViewportComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleGlobalKeyDown($event)',
  },
})
export class App {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  private readonly keyboardShortcuts = inject(KeyboardShortcutsService);
  readonly cubeStateService = inject(CubeStateService);
  readonly toastService = inject(ToastService);

  readonly t = this.languageService.t;
  readonly toastMessage = this.toastService.message;
  readonly activePage = this.cubeStateService.activePage;

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((e) => {
        const url = e.urlAfterRedirects;
        this.cubeStateService.setActivePage(this.resolvePageFromUrl(url));

        if (!url.includes('custom') && this.cubeStateService.is3DPaintMode()) {
          this.cubeStateService.set3DPaintMode(false);
        }

        if (typeof window !== 'undefined' && (url.includes('moves=') || url.includes('state='))) {
          const loaded = this.cubeStateService.loadStateFromUrl(url);
          if (loaded) {
            this.toastService.show(this.t().shareLoadedNotification);
          }
        }
      });

    if (typeof window !== 'undefined') {
      const loaded = this.cubeStateService.loadStateFromUrl();
      if (loaded) {
        setTimeout(() => {
          this.toastService.show(this.t().shareLoadedNotification);
        }, 500);
      }
    }
  }

  resolvePageFromUrl(url: string): AppPage {
    const path = url.split('?')[0].split('#')[0].replace(/^\/+/, '');
    if (path.startsWith('validator')) return 'validator';
    if (path.startsWith('tutorial')) return 'tutorial';
    if (path.startsWith('math')) return 'math';
    if (path.startsWith('custom')) return 'custom';
    if (path.startsWith('solve')) return 'solve';
    if (path.startsWith('share')) return 'share';
    if (path.startsWith('settings')) return 'settings';
    if (path.startsWith('shortcuts')) return 'shortcuts';
    return 'home';
  }

  handleGlobalKeyDown(event: KeyboardEvent): void {
    this.keyboardShortcuts.handleGlobalKeyDown(event, {
      openShortcuts: () => {
        void this.router.navigateByUrl('/shortcuts');
      },
    });
  }
}
