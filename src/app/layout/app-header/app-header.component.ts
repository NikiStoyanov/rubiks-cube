import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService } from '../../core/i18n/language.service';

/**
 * Top sticky navigation bar with 5 primary workspace routes, right-hand Shortcuts/Settings
 * route links, and responsive mobile tab bar.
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
  readonly t = this.languageService.t;
}
