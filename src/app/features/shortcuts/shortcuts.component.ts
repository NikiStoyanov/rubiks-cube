import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../core/i18n/language.service';
import { CubeStateService } from '../../core/services/cube-state.service';

@Component({
  selector: 'app-shortcuts',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shortcuts.component.html',
  styleUrl: './shortcuts.component.css',
})
export class ShortcutsComponent {
  private readonly languageService = inject(LanguageService);
  private readonly cubeStateService = inject(CubeStateService);

  readonly t = this.languageService.t;
  readonly shortcutsEnabled = this.cubeStateService.shortcutsEnabled;

  readonly faceKeys = ['R', 'L', 'U', 'D', 'F', 'B'] as const;
  readonly sliceKeys = ['M', 'E', 'S'] as const;
}
