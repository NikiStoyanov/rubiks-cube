import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../services/language.service';
import { CubeMovesGuideComponent } from '../shared/cube-moves-guide/cube-moves-guide.component';
import { CubeMoveVisualComponent } from '../shared/cube-move-visual/cube-move-visual.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, CubeMovesGuideComponent, CubeMoveVisualComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;
  readonly isHeroPreviewActive = signal<boolean>(false);
}
