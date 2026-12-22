import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LanguageService } from '../../../core/i18n/language.service';
import { type MoveCatalogCode } from '../../../core/i18n/translations.types';
import { CubeMoveVisualComponent } from '../../../shared/components/cube-move-visual/cube-move-visual.component';

export type MoveCategory = 'all' | 'basic' | 'double' | 'slice';

export interface MovePreviewItem {
  readonly code: MoveCatalogCode;
  readonly category: 'basic' | 'double' | 'slice';
  readonly badgeColor: 'red' | 'orange' | 'amber' | 'cyan' | 'green' | 'blue' | 'purple';
}

export const MOVE_PREVIEW_CATALOG: readonly MovePreviewItem[] = [
  { code: 'R', category: 'basic', badgeColor: 'red' },
  { code: "R'", category: 'basic', badgeColor: 'red' },
  { code: 'R2', category: 'double', badgeColor: 'red' },
  { code: 'L', category: 'basic', badgeColor: 'orange' },
  { code: "L'", category: 'basic', badgeColor: 'orange' },
  { code: 'L2', category: 'double', badgeColor: 'orange' },
  { code: 'U', category: 'basic', badgeColor: 'amber' },
  { code: "U'", category: 'basic', badgeColor: 'amber' },
  { code: 'U2', category: 'double', badgeColor: 'amber' },
  { code: 'D', category: 'basic', badgeColor: 'cyan' },
  { code: "D'", category: 'basic', badgeColor: 'cyan' },
  { code: 'D2', category: 'double', badgeColor: 'cyan' },
  { code: 'F', category: 'basic', badgeColor: 'green' },
  { code: "F'", category: 'basic', badgeColor: 'green' },
  { code: 'F2', category: 'double', badgeColor: 'green' },
  { code: 'B', category: 'basic', badgeColor: 'blue' },
  { code: "B'", category: 'basic', badgeColor: 'blue' },
  { code: 'B2', category: 'double', badgeColor: 'blue' },
  { code: 'M', category: 'slice', badgeColor: 'purple' },
  { code: "M'", category: 'slice', badgeColor: 'purple' },
  { code: 'E', category: 'slice', badgeColor: 'purple' },
  { code: "E'", category: 'slice', badgeColor: 'purple' },
  { code: 'S', category: 'slice', badgeColor: 'purple' },
  { code: "S'", category: 'slice', badgeColor: 'purple' },
];

let nextGuideUid = 0;

@Component({
  selector: 'app-cube-moves-guide',
  imports: [CubeMoveVisualComponent],
  templateUrl: './cube-moves-guide.component.html',
  styleUrl: './cube-moves-guide.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubeMovesGuideComponent {
  private readonly languageService = inject(LanguageService);

  private readonly uid = ++nextGuideUid;
  readonly holdHeadingId = `guide-hold-heading-${this.uid}`;
  readonly movesHeadingId = `guide-moves-heading-${this.uid}`;

  readonly t = this.languageService.t;
  readonly activeCategory = signal<MoveCategory>('all');
  readonly hoveredMove = signal<MoveCatalogCode | null>(null);

  readonly filteredMoves = computed(() => {
    const cat = this.activeCategory();
    if (cat === 'all') return MOVE_PREVIEW_CATALOG;
    return MOVE_PREVIEW_CATALOG.filter((m) => m.category === cat);
  });

  setCategory(cat: MoveCategory): void {
    this.activeCategory.set(cat);
  }

  setHoveredMove(move: MoveCatalogCode): void {
    this.hoveredMove.set(move);
  }

  clearHoveredMove(move: MoveCatalogCode): void {
    if (this.hoveredMove() === move) {
      this.hoveredMove.set(null);
    }
  }

  toggleTouchPreview(move: MoveCatalogCode): void {
    this.hoveredMove.update((curr) => (curr === move ? null : move));
  }

  getMoveCardAriaLabel(code: MoveCatalogCode): string {
    const tr = this.t();
    return this.languageService.format(tr.aria.movePreviewCardTemplate, {
      name: tr.moveCatalog[code],
      code,
    });
  }
}
