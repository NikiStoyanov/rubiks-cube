import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService } from '../../../services/language.service';
import { WorkspacePanel } from '../../../types/cube';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './app-footer.component.html',
  styleUrl: './app-footer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppFooterComponent {
  private readonly languageService = inject(LanguageService);

  readonly compact = input<boolean>(false);
  readonly panelToggle = output<WorkspacePanel>();

  readonly t = this.languageService.t;
  readonly language = this.languageService.language;

  toggleLanguage(): void {
    this.languageService.toggleLanguage();
  }
}
