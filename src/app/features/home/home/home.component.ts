import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/i18n/language.service';
import { CubeMovesGuideComponent } from '../cube-moves-guide/cube-moves-guide.component';
import { CubeMoveVisualComponent } from '../../../shared/components/cube-move-visual/cube-move-visual.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CubeMovesGuideComponent, CubeMoveVisualComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;
}
