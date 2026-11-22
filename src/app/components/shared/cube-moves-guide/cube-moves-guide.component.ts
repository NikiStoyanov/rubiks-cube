import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../services/language.service';
import { StandardMove } from '../../../types/cube';
import { CubeMoveVisualComponent } from '../cube-move-visual/cube-move-visual.component';

export type MoveCategory = 'all' | 'basic' | 'double' | 'slice';

export interface MovePreviewItem {
  code: StandardMove;
  category: 'basic' | 'double' | 'slice';
  badgeColor: 'red' | 'orange' | 'amber' | 'cyan' | 'green' | 'blue' | 'purple';
  dirIcon: string;
  nameBg: string;
  nameEn: string;
  dirBg: string;
  dirEn: string;
  descBg: string;
  descEn: string;
}

export const MOVE_PREVIEW_CATALOG: readonly MovePreviewItem[] = [
  // Right (R)
  {
    code: 'R',
    category: 'basic',
    badgeColor: 'red',
    dirIcon: '⬆️',
    nameBg: 'Дясна нагоре (Right)',
    nameEn: 'Right Clockwise',
    dirBg: 'Нагоре 90°',
    dirEn: 'Up 90° (CW)',
    descBg: 'Десният слой се завърта НАГОРЕ (от вас към тавана).',
    descEn: 'Rotate right slice UPWARDS (front goes up to top).',
  },
  {
    code: "R'",
    category: 'basic',
    badgeColor: 'red',
    dirIcon: '⬇️',
    nameBg: 'Дясна надолу (R Prime)',
    nameEn: 'Right Counter-Clockwise',
    dirBg: 'Надолу 90°',
    dirEn: 'Down 90° (CCW)',
    descBg: 'Десният слой се завърта НАДОЛУ (от тавана към вас).',
    descEn: 'Rotate right slice DOWNWARDS (top goes down to front).',
  },
  {
    code: 'R2',
    category: 'double',
    badgeColor: 'red',
    dirIcon: '↕️',
    nameBg: 'Дясна двойна (180°)',
    nameEn: 'Right Double (180°)',
    dirBg: '180° оборот',
    dirEn: '180° half-turn',
    descBg: 'Завъртате дясната стена два пъти (напред ↔ назад).',
    descEn: 'Half-turn (two 90° turns) of the right layer.',
  },

  // Left (L)
  {
    code: 'L',
    category: 'basic',
    badgeColor: 'orange',
    dirIcon: '⬇️',
    nameBg: 'Лява надолу (Left)',
    nameEn: 'Left Clockwise',
    dirBg: 'Надолу 90°',
    dirEn: 'Down 90° (CW)',
    descBg: 'По часовника (гледано отляво): предният ръб отива НАДОЛУ!',
    descEn: 'Clockwise when looking at Left face: front rotates DOWN.',
  },
  {
    code: "L'",
    category: 'basic',
    badgeColor: 'orange',
    dirIcon: '⬆️',
    nameBg: 'Лява нагоре (L Prime)',
    nameEn: 'Left Counter-Clockwise',
    dirBg: 'Нагоре 90°',
    dirEn: 'Up 90° (CCW)',
    descBg: 'Обратно на часовника: левият слой отива НАГОРЕ (напр. за Маргаритка).',
    descEn: 'Counter-clockwise looking at Left face: front rotates UP.',
  },
  {
    code: 'L2',
    category: 'double',
    badgeColor: 'orange',
    dirIcon: '↕️',
    nameBg: 'Лява двойна (180°)',
    nameEn: 'Left Double (180°)',
    dirBg: '180° оборот',
    dirEn: '180° half-turn',
    descBg: 'Двойно завъртане (180°) на левия слой.',
    descEn: 'Half-turn (180°) rotation of the left layer.',
  },

  // Up (U)
  {
    code: 'U',
    category: 'basic',
    badgeColor: 'amber',
    dirIcon: '⬅️',
    nameBg: 'Горна наляво (Up)',
    nameEn: 'Up Clockwise',
    dirBg: 'Наляво 90°',
    dirEn: 'Left 90° (CW)',
    descBg: 'Показалец на дясната ръка бута горния слой НАЛЯВО.',
    descEn: 'Right index pushes upper layer LEFTWARDS (clockwise from top).',
  },
  {
    code: "U'",
    category: 'basic',
    badgeColor: 'amber',
    dirIcon: '➡️',
    nameBg: 'Горна надясно (U Prime)',
    nameEn: 'Up Counter-Clockwise',
    dirBg: 'Надясно 90°',
    dirEn: 'Right 90° (CCW)',
    descBg: 'Показалец на лявата ръка бута горния слой НАДЯСНО.',
    descEn: 'Left index pushes upper layer RIGHTWARDS (CCW from top).',
  },
  {
    code: 'U2',
    category: 'double',
    badgeColor: 'amber',
    dirIcon: '↔️',
    nameBg: 'Горна двойна (180°)',
    nameEn: 'Up Double (180°)',
    dirBg: '180° оборот',
    dirEn: '180° half-turn',
    descBg: 'Половин оборот (180°) на горния капак.',
    descEn: 'Half-turn (180°) rotation of top face.',
  },

  // Down (D)
  {
    code: 'D',
    category: 'basic',
    badgeColor: 'cyan',
    dirIcon: '➡️',
    nameBg: 'Долна надясно (Down)',
    nameEn: 'Down Clockwise',
    dirBg: 'Надясно 90°',
    dirEn: 'Right 90° (CW)',
    descBg: 'Безименен пръст на лявата ръка бута долния слой НАДЯСНО.',
    descEn: 'Left ring finger pushes bottom layer RIGHTWARDS (CW from below).',
  },
  {
    code: "D'",
    category: 'basic',
    badgeColor: 'cyan',
    dirIcon: '⬅️',
    nameBg: 'Долна наляво (D Prime)',
    nameEn: 'Down Counter-Clockwise',
    dirBg: 'Наляво 90°',
    dirEn: 'Left 90° (CCW)',
    descBg: 'Безименен пръст на дясната ръка бута долния слой НАЛЯВО.',
    descEn: 'Right ring finger pushes bottom layer LEFTWARDS (CCW from below).',
  },
  {
    code: 'D2',
    category: 'double',
    badgeColor: 'cyan',
    dirIcon: '↔️',
    nameBg: 'Долна двойна (180°)',
    nameEn: 'Down Double (180°)',
    dirBg: '180° оборот',
    dirEn: '180° half-turn',
    descBg: 'Половин оборот (180°) на долната основа.',
    descEn: 'Half-turn (180°) rotation of bottom face.',
  },

  // Front (F)
  {
    code: 'F',
    category: 'basic',
    badgeColor: 'green',
    dirIcon: '↻',
    nameBg: 'Лице по часовника (Front)',
    nameEn: 'Front Clockwise',
    dirBg: 'По часовника 90°',
    dirEn: 'Clockwise 90°',
    descBg: 'Предната стена към вас се върти по часовниковата стрелка.',
    descEn: 'Front face facing you rotates clockwise 90°.',
  },
  {
    code: "F'",
    category: 'basic',
    badgeColor: 'green',
    dirIcon: '↺',
    nameBg: 'Лице обратно (F Prime)',
    nameEn: 'Front Counter-Clockwise',
    dirBg: 'Обратно 90°',
    dirEn: 'CCW 90°',
    descBg: 'Предната стена към вас се върти обратно на часовника.',
    descEn: 'Front face facing you rotates counter-clockwise 90°.',
  },
  {
    code: 'F2',
    category: 'double',
    badgeColor: 'green',
    dirIcon: '⟳',
    nameBg: 'Лице двойна (180°)',
    nameEn: 'Front Double (180°)',
    dirBg: '180° оборот',
    dirEn: '180° half-turn',
    descBg: 'Завърта предната стена на 180° (надолу ↔ горе).',
    descEn: 'Half-turn (180°) rotation of front face.',
  },

  // Back (B)
  {
    code: 'B',
    category: 'basic',
    badgeColor: 'blue',
    dirIcon: '↖️',
    nameBg: 'Задна (Back)',
    nameEn: 'Back Clockwise',
    dirBg: 'Отзад по часовника',
    dirEn: 'Back CW 90°',
    descBg: 'По часовника гледано отзад: десният заден ръб отива НАГОРЕ и наляво.',
    descEn: 'Clockwise looking from behind: right-back rotates UP & left.',
  },
  {
    code: "B'",
    category: 'basic',
    badgeColor: 'blue',
    dirIcon: '↘️',
    nameBg: 'Задна обратна (B Prime)',
    nameEn: 'Back Counter-Clockwise',
    dirBg: 'Отзад обратно',
    dirEn: 'Back CCW 90°',
    descBg: 'Обратно на часовника отзад: горният заден ръб отива надясно и НАДОЛУ.',
    descEn: 'Counter-clockwise looking from behind: top-back rotates DOWN.',
  },
  {
    code: 'B2',
    category: 'double',
    badgeColor: 'blue',
    dirIcon: '↕️',
    nameBg: 'Задна двойна (180°)',
    nameEn: 'Back Double (180°)',
    dirBg: '180° оборот',
    dirEn: '180° half-turn',
    descBg: 'Половин оборот (180°) на задната стена.',
    descEn: 'Half-turn (180°) rotation of back face.',
  },

  // Slice Moves (M, E, S)
  {
    code: 'M',
    category: 'slice',
    badgeColor: 'purple',
    dirIcon: '⬇️',
    nameBg: 'Среден вертикален слой (M)',
    nameEn: 'Middle Slice (M)',
    dirBg: 'Надолу (като L)',
    dirEn: 'Down (follows L)',
    descBg: 'Средният слой между L и R следва посоката на L (отгоре надолу).',
    descEn: 'Middle slice between L & R turns in the same direction as L.',
  },
  {
    code: "M'",
    category: 'slice',
    badgeColor: 'purple',
    dirIcon: '⬆️',
    nameBg: 'Среден обратен (M Prime)',
    nameEn: 'Middle Inverse (M\')',
    dirBg: 'Нагоре (като L\')',
    dirEn: 'Up (follows L\')',
    descBg: 'Средният слой се вдига НАГОРЕ — много удобен при напреднали методи.',
    descEn: 'Middle slice turns UPWARDS (same direction as L\').',
  },
  {
    code: 'E',
    category: 'slice',
    badgeColor: 'purple',
    dirIcon: '➡️',
    nameBg: 'Екваториален пояс (E)',
    nameEn: 'Equatorial Slice (E)',
    dirBg: 'Надясно (като D)',
    dirEn: 'Right (follows D)',
    descBg: 'Средният хоризонтален пояс следва посоката на D (надясно).',
    descEn: 'Horizontal middle belt turns in the same direction as D.',
  },
  {
    code: "E'",
    category: 'slice',
    badgeColor: 'purple',
    dirIcon: '⬅️',
    nameBg: 'Екваториален обратен (E\')',
    nameEn: 'Equatorial Inverse (E\')',
    dirBg: 'Наляво (като D\')',
    dirEn: 'Left (follows D\')',
    descBg: 'Средният хоризонтален пояс се върти наляво (посоката на D\').',
    descEn: 'Horizontal middle belt turns LEFTWARDS (follows D\').',
  },
  {
    code: 'S',
    category: 'slice',
    badgeColor: 'purple',
    dirIcon: '↻',
    nameBg: 'Преден среден слой (S)',
    nameEn: 'Standing Slice (S)',
    dirBg: 'По часовника (като F)',
    dirEn: 'CW (follows F)',
    descBg: 'Средният слой между F и B се върти по часовника като F.',
    descEn: 'Middle slice between F & B turns clockwise like F.',
  },
  {
    code: "S'",
    category: 'slice',
    badgeColor: 'purple',
    dirIcon: '↺',
    nameBg: 'Преден среден обратен (S\')',
    nameEn: 'Standing Inverse (S\')',
    dirBg: 'Обратно (като F\')',
    dirEn: 'CCW (follows F\')',
    descBg: 'Средният слой между F и B се върти обратно на часовника като F\'.',
    descEn: 'Middle slice between F & B turns counter-clockwise like F\'.',
  },
];

@Component({
  selector: 'app-cube-moves-guide',
  standalone: true,
  imports: [CubeMoveVisualComponent, RouterLink],
  templateUrl: './cube-moves-guide.component.html',
  styleUrl: './cube-moves-guide.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubeMovesGuideComponent {
  private readonly languageService = inject(LanguageService);

  readonly showCloseBtn = input<boolean>(true);
  readonly close = output<void>();

  readonly t = this.languageService.t;
  readonly language = this.languageService.language;

  readonly activeCategory = signal<MoveCategory>('all');
  readonly hoveredMove = signal<StandardMove | null>(null);

  readonly isBg = computed(() => this.language() === 'bg');

  readonly filteredMoves = computed(() => {
    const cat = this.activeCategory();
    if (cat === 'all') return MOVE_PREVIEW_CATALOG;
    return MOVE_PREVIEW_CATALOG.filter((m) => m.category === cat);
  });

  setCategory(cat: MoveCategory): void {
    this.activeCategory.set(cat);
  }

  setHoveredMove(move: StandardMove): void {
    this.hoveredMove.set(move);
  }

  clearHoveredMove(move: StandardMove): void {
    if (this.hoveredMove() === move) {
      this.hoveredMove.set(null);
    }
  }

  toggleTouchPreview(move: StandardMove): void {
    this.hoveredMove.update((curr) => (curr === move ? null : move));
  }
}
