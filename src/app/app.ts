import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AppPage, WorkspacePanel } from './types/cube';
import { LanguageService } from './services/language.service';
import { CubeStateService } from './services/cube-state.service';
import { ToastService } from './services/toast.service';
import { KeyboardShortcutsService } from './services/keyboard-shortcuts.service';
import { AppHeaderComponent } from './components/layout/app-header/app-header.component';
import { AppFooterComponent } from './components/layout/app-footer/app-footer.component';
import { CubeViewportComponent } from './components/cube/cube-viewport/cube-viewport.component';
import { WorkspacePanelsComponent } from './components/layout/workspace-panels/workspace-panels.component';

/**
 * Root application shell orchestrating routing synchronization, global keyboard shortcuts,
 * active tool panel state, and layout composition.
 */
@Component({
  selector: 'app-root',
  imports: [
    AppHeaderComponent,
    AppFooterComponent,
    CubeViewportComponent,
    WorkspacePanelsComponent,
  ],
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
  readonly activePanel = signal<WorkspacePanel | null>(null);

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
        this.activePanel.set(null);

        if (
          typeof window !== 'undefined' &&
          (url.includes('c=') || url.includes('moves=') || url.includes('state='))
        ) {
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

  private resolvePageFromUrl(url: string): AppPage {
    if (url.includes('validator')) return 'validator';
    if (url.includes('tutorial')) return 'tutorial';
    if (url.includes('math')) return 'math';
    if (url.includes('custom')) return 'custom';
    return 'home';
  }

  togglePanel(panel: WorkspacePanel): void {
    if (panel === 'guide' && this.activePage() === 'home') {
      this.activePanel.set(null);
      return;
    }
    this.activePanel.update((p) => (p === panel ? null : panel));
  }

  openPanel(panel: WorkspacePanel): void {
    this.activePanel.set(panel);
  }

  closeActivePanel(): void {
    this.activePanel.set(null);
  }

  handleGlobalKeyDown(event: KeyboardEvent): void {
    this.keyboardShortcuts.handleGlobalKeyDown(event, this.activePanel(), {
      closePanel: () => this.closeActivePanel(),
      toggleShortcuts: () => this.togglePanel('shortcuts'),
    });
  }
}
