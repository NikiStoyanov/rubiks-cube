import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService } from '../../../services/language.service';
import { AppPage, WorkspacePanel } from '../../../types/cube';

/**
 * Top sticky navigation bar, quick-action buttons (Solve, Share, Guide, Hotkeys, Settings),
 * and mobile secondary tab strip.
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppHeaderComponent {
  private readonly languageService = inject(LanguageService);

  readonly activePage = input.required<AppPage>();
  readonly activePanel = input<WorkspacePanel | null>(null);
  readonly panelToggle = output<WorkspacePanel>();

  readonly t = this.languageService.t;
}
