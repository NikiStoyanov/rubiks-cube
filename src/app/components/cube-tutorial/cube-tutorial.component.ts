import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { CubeStateService } from '../../services/cube-state.service';
import {
  TUTORIAL_STEPS,
  TutorialStep,
  TutorialCase,
  RubikGroupAlgebra,
} from '../../math/group-algebra';
import { type SolveResult } from '../../math/cube-solver';
import { StandardMove } from '../../types/cube';
import { CubeStepVisualComponent } from '../shared/cube-step-visual/cube-step-visual.component';
import { CubeMovesGuideComponent } from '../shared/cube-moves-guide/cube-moves-guide.component';

export interface MoveGuideDetail {
  code: StandardMove;
  arrow: string;
  nameBg: string;
  nameEn: string;
  actionBg: string;
  actionEn: string;
}

export const MOVE_DETAILS: Record<string, MoveGuideDetail> = {
  'R': { code: 'R', arrow: '⬆️', nameBg: 'Дясна нагоре', nameEn: 'Right Up', actionBg: 'Завъртете дясната страна на 90° нагоре (по часовника)', actionEn: 'Rotate right face 90° upwards (clockwise)' },
  "R'": { code: "R'", arrow: '⬇️', nameBg: 'Дясна надолу', nameEn: 'Right Down', actionBg: 'Завъртете дясната страна на 90° надолу (обратно)', actionEn: 'Rotate right face 90° downwards (counter-clockwise)' },
  'U': { code: 'U', arrow: '⬅️', nameBg: 'Горна наляво', nameEn: 'Up Left', actionBg: 'Завъртете горната страна на 90° наляво (по часовника)', actionEn: 'Rotate top face 90° to the left (clockwise)' },
  "U'": { code: "U'", arrow: '➡️', nameBg: 'Горна надясно', nameEn: 'Up Right', actionBg: 'Завъртете горната страна на 90° надясно (обратно)', actionEn: 'Rotate top face 90° to the right (counter-clockwise)' },
  'F': { code: 'F', arrow: '↻', nameBg: 'Лице по часовника', nameEn: 'Front Clockwise', actionBg: 'Завъртете предната страна на 90° по часовника', actionEn: 'Rotate front face 90° clockwise' },
  "F'": { code: "F'", arrow: '↺', nameBg: 'Лице обратно', nameEn: 'Front Counter', actionBg: 'Завъртете предната страна на 90° обратно на часовника', actionEn: 'Rotate front face 90° counter-clockwise' },
  'L': { code: 'L', arrow: '⬇️', nameBg: 'Лява надолу', nameEn: 'Left Down', actionBg: 'Завъртете лявата страна на 90° надолу (по часовника)', actionEn: 'Rotate left face 90° downwards (clockwise)' },
  "L'": { code: "L'", arrow: '⬆️', nameBg: 'Лява нагоре', nameEn: 'Left Up', actionBg: 'Завъртете лявата страна на 90° нагоре (обратно)', actionEn: 'Rotate left face 90° upwards (counter-clockwise)' },
  'D': { code: 'D', arrow: '➡️', nameBg: 'Долна надясно', nameEn: 'Down Right', actionBg: 'Завъртете долната страна на 90° надясно (по часовника)', actionEn: 'Rotate bottom face 90° to the right (clockwise)' },
  "D'": { code: "D'", arrow: '⬅️', nameBg: 'Долна наляво', nameEn: 'Down Left', actionBg: 'Завъртете долната страна на 90° наляво (обратно)', actionEn: 'Rotate bottom face 90° to the left (counter-clockwise)' },
  'B': { code: 'B', arrow: '↺', nameBg: 'Задна страна', nameEn: 'Back Clockwise', actionBg: 'Завъртете задната страна на 90° по часовника', actionEn: 'Rotate back face 90° clockwise' },
  "B'": { code: "B'", arrow: '↻', nameBg: 'Задна обратно', nameEn: 'Back Counter', actionBg: 'Завъртете задната страна на 90° обратно на часовника', actionEn: 'Rotate back face 90° counter-clockwise' },
  'R2': { code: 'R2', arrow: '🔄', nameBg: 'Дясна 180°', nameEn: 'Right Double (180°)', actionBg: 'Завъртете десния слой на 180° (два пъти)', actionEn: 'Rotate right face 180° (two quarter turns)' },
  'U2': { code: 'U2', arrow: '🔄', nameBg: 'Горна 180°', nameEn: 'Up Double (180°)', actionBg: 'Завъртете горния слой на 180° (два пъти)', actionEn: 'Rotate top face 180° (two quarter turns)' },
  'F2': { code: 'F2', arrow: '🔄', nameBg: 'Лице 180°', nameEn: 'Front Double (180°)', actionBg: 'Завъртете предния слой на 180° (два пъти)', actionEn: 'Rotate front face 180° (two quarter turns)' },
};

@Component({
  selector: 'app-cube-tutorial',
  standalone: true,
  imports: [CubeStepVisualComponent, CubeMovesGuideComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cube-tutorial.component.html',
  styleUrl: './cube-tutorial.component.css',
})
export class CubeTutorialComponent {
  private readonly languageService = inject(LanguageService);
  private readonly cubeStateService = inject(CubeStateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly language = this.languageService.language;
  readonly t = this.languageService.t;
  readonly isAnimating = this.cubeStateService.isAnimating;

  readonly steps = TUTORIAL_STEPS;
  readonly currentStepIndex = signal<number>(0);
  readonly selectedCaseIndex = signal<number>(0);
  readonly currentMoveIndex = signal<number>(0);

  readonly isStepExecuting = signal<boolean>(false);
  readonly isStepExpanded = signal<boolean>(true);
  readonly completedSteps = signal<Set<number>>(new Set());
  readonly showMathNote = signal<boolean>(false);

  // Advanced learning tools
  readonly isAutoPlaying = signal<boolean>(false);
  readonly playbackSpeed = signal<number>(1);
  readonly isPracticeMode = signal<boolean>(false);
  readonly showHint = signal<boolean>(true);
  readonly showNotationGuide = signal<boolean>(false);
  readonly showSolver = signal<boolean>(false);
  readonly solveResult = signal<SolveResult | null>(null);
  readonly practiceFeedback = signal<{ success: boolean; message: string } | null>(null);

  private autoPlayTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.stopAutoPlay());
  }

  // Quick move buttons for interactive manual practice
  readonly manualMoveKeys: StandardMove[] = [
    'R', "R'", 'U', "U'", 'F', "F'", 'L', "L'", 'D', "D'", 'B', "B'", 'R2', 'U2', 'F2',
  ];

  get isBg(): boolean {
    return this.language() === 'bg';
  }

  readonly currentStep = computed<TutorialStep>(() => {
    return this.steps[this.currentStepIndex()] || this.steps[0];
  });

  readonly currentCase = computed<TutorialCase | null>(() => {
    const cases = this.currentStep().cases;
    if (!cases || cases.length === 0) return null;
    return cases[this.selectedCaseIndex()] || cases[0];
  });

  readonly activeAlgorithm = computed<string>(() => {
    const activeCase = this.currentCase();
    return activeCase ? activeCase.algorithm : this.currentStep().algorithm;
  });

  readonly currentStepMoves = computed<StandardMove[]>(() => {
    return this.activeAlgorithm()
      .split(' ')
      .filter(Boolean) as StandardMove[];
  });

  readonly progressPercent = computed<number>(() => {
    return Math.round(((this.currentStepIndex() + 1) / this.steps.length) * 100);
  });

  readonly isStepCompleted = computed<boolean>(() => {
    return this.currentMoveIndex() >= this.currentStepMoves().length && this.currentStepMoves().length > 0;
  });

  toggleHint(): void {
    this.showHint.update((v) => !v);
  }

  getMoveDetail(move: string | undefined): MoveGuideDetail {
    if (!move) {
      return {
        code: 'U' as StandardMove,
        arrow: '✓',
        nameBg: 'Завършено',
        nameEn: 'Done',
        actionBg: 'Алгоритъмът е завършен',
        actionEn: 'Algorithm completed',
      };
    }
    return (
      MOVE_DETAILS[move] || {
        code: move as StandardMove,
        arrow: '🔄',
        nameBg: move,
        nameEn: move,
        actionBg: `Завъртане ${move}`,
        actionEn: `Turn ${move}`,
      }
    );
  }

  readonly nextExpectedMove = computed<string>(() => {
    const moves = this.currentStepMoves();
    const idx = this.currentMoveIndex();
    return moves[idx] || '';
  });

  isNextExpectedMove(key: string): boolean {
    return this.showHint() && this.nextExpectedMove() === key;
  }

  readonly currentOrientationGuide = computed<{ icon: string; textBg: string; textEn: string }>(() => {
    const step = this.currentStep();
    const c = this.currentCase();
    const cId = c?.id;

    if (step.id === 'white_daisy') {
      return {
        icon: '🌼',
        textBg: 'Дръжте ЖЪЛТИЯ център НАГОРЕ (U). Гледайте ПРЕДНАТА стена (FRONT FACE) и качете 4-те бели ръба около жълтия център; при нужда завъртайте U за празно място!',
        textEn: 'Hold the YELLOW center UP (U). Look at the FRONT FACE and bring all 4 white edges around yellow; turn U first if the top spot already has a petal!',
      };
    }

    if (step.id === 'white_cross') {
      if (cId === 'daisy') {
        return {
          icon: '🌼',
          textBg: 'Дръжте ЖЪЛТИЯ център отгоре (U), а белия отдолу (D). Събираме 4-те бели ръба около жълтия център.',
          textEn: 'Hold YELLOW center on top (U), white on bottom (D). Gather 4 white edges around the yellow center.',
        };
      }
      return {
        icon: '⚪',
        textBg: 'Дръжте БЕЛИЯ център отдолу (D) или отгоре (U). Напаснете страничния цвят на ръба с центъра.',
        textEn: 'Hold WHITE center on bottom (D) or top (U). Match edge side color with its center.',
      };
    }

    if (step.id === 'first_layer_corners') {
      return {
        icon: '⚪',
        textBg: 'БЯЛАТА стена е отдолу (D). Завъртете горния слой така, че бялото ъгълче да застане горе-вдясно точно над целевия си слот.',
        textEn: 'WHITE face on bottom (D). Turn top layer so white corner is top-right directly above target slot.',
      };
    }

    if (step.id === 'second_layer_edges') {
      return {
        icon: '🟧',
        textBg: 'БЯЛОТО е отдолу (D), ЖЪЛТОТО е отгоре (U). Напаснете цвета на предния ръб с предния център (прави буква „Т“).',
        textEn: 'WHITE on bottom (D), YELLOW on top (U). Match front edge color with front center (forms a "T").',
      };
    }

    if (step.id === 'yellow_cross') {
      if (cId === 'l_shape') {
        return {
          icon: '↖️',
          textBg: 'ЖЪЛТОТО е отгоре (U). Дръжте малката жълта стрелка горе-вляво (на 9 и 12 часа ↖️), сочеща нагоре и наляво.',
          textEn: 'YELLOW on top (U). Hold yellow L-shape in top-left (9 and 12 o\'clock ↖️).',
        };
      }
      if (cId === 'horizontal_line') {
        return {
          icon: '➖',
          textBg: 'ЖЪЛТОТО е отгоре (U). Дръжте жълтата линия хоризонтално (отляво надясно ➖).',
          textEn: 'YELLOW on top (U). Hold yellow line horizontally (left-to-right ➖).',
        };
      }
      return {
        icon: '🟡',
        textBg: 'ЖЪЛТОТО е отгоре (U). При единична точка изпълнете формулата веднъж от произволна страна.',
        textEn: 'YELLOW on top (U). For a single dot, execute the formula from any angle.',
      };
    }

    if (step.id === 'align_yellow_edges') {
      if (cId === 'adjacent_swap') {
        return {
          icon: '🔄',
          textBg: 'ЖЪЛТОТО е отгоре (U). Дръжте двата съвпадащи ръба отзад (B) и отдясно (R). Алгоритъмът ще размени предния и левия!',
          textEn: 'YELLOW on top (U). Hold two matching edges at Back (B) and Right (R). Algorithm swaps Front and Left!',
        };
      }
      if (cId === 'opposite_swap') {
        return {
          icon: '↔️',
          textBg: 'ЖЪЛТОТО е отгоре (U). При срещуположни съвпадащи ръбове изпълнете алгоритъма веднъж, за да станат съседни.',
          textEn: 'YELLOW on top (U). For opposite matching edges, execute algorithm once to get adjacent matching edges.',
        };
      }
      return {
        icon: '✓',
        textBg: 'ЖЪЛТОТО е отгоре (U). Всички 4 ръба съвпадат със страничните центрове — преминете към Стъпка 6!',
        textEn: 'YELLOW on top (U). All 4 edges match their centers — proceed to Step 6!',
      };
    }

    if (step.id === 'position_yellow_corners') {
      if (cId === 'one_corner_correct') {
        return {
          icon: '🎯',
          textBg: 'ЖЪЛТОТО е отгоре (U). Дръжте правилния връх отпред-вдясно (UFR). Алгоритъмът циклира останалите 3 върха.',
          textEn: 'YELLOW on top (U). Hold the correct corner at Front-Right (UFR). Algorithm cycles the other 3 corners.',
        };
      }
      return {
        icon: '🔍',
        textBg: 'ЖЪЛТОТО е отгоре (U). Ако няма нито един верен връх, изпълнете от произволна страна; след това ще има 1 верен връх.',
        textEn: 'YELLOW on top (U). If no corners in place, execute from any side; then 1 corner will be in place.',
      };
    }

    if (step.id === 'orient_yellow_corners_solved') {
      if (cId === 'next_corner') {
        return {
          icon: '👆',
          textBg: 'Не въртете целия куб! Завъртете САМО горния слой (U\' / U), за да вкарате следващия обърнат ъгъл отпред-вдясно (UFR).',
          textEn: 'Do NOT rotate the whole cube! Turn ONLY the top face (U\' / U) to bring the next twisted corner into UFR.',
        };
      }
      return {
        icon: '🏆',
        textBg: 'ЖЪЛТОТО е отгоре (U). Дръжте ненареден връх отпред-вдясно (UFR) и повтаряйте R\' D\' R D, докато жълтото отиде отгоре. Въртете САМО горната страна (U) за следващия връх!',
        textEn: 'YELLOW on top (U). Hold unsolved corner at Front-Right (UFR) and repeat R\' D\' R D until yellow faces Up. Turn ONLY the U face to bring next corner!',
      };
    }

    return {
      icon: '🧭',
      textBg: 'Дръжте бялото отдолу, жълтото отгоре.',
      textEn: 'Hold white on bottom, yellow on top.',
    };
  });

  readonly currentMnemonic = computed<{ titleBg: string; titleEn: string; descBg: string; descEn: string } | null>(() => {
    const step = this.currentStep();
    if (step.id === 'first_layer_corners') {
      return {
        titleBg: 'Десен тригер (Sexy Move) [R U R\' U\']',
        titleEn: 'Right Trigger (Sexy Move) [R U R\' U\']',
        descBg: '⬆️ Вдигаш дясното → ⬅️ Горната бяга наляво → ⬇️ Връщаш дясното → ➡️ Горната се връща. Повтори 1 до 5 пъти, докато бялото слезе долу!',
        descEn: '⬆️ Right up → ⬅️ Top left → ⬇️ Right down → ➡️ Top right. Repeat 1 to 5 times until white faces down!',
      };
    }
    if (step.id === 'second_layer_edges') {
      return {
        titleBg: 'Конюгиран тригер: Буташ → Десен тригер → Ляв тригер',
        titleEn: 'Conjugated Trigger: Push Away → Right Trigger → Left Trigger',
        descBg: 'За вмъкване Надясно: U (буташ наляво) → правиш Десен тригер [R U R\' U\'] → завърташ към съседната стена и затваряш с Ляв тригер [F\' U F].',
        descEn: 'To insert Right: U (push away) → Right Trigger [R U R\' U\'] → turn to adjacent face and close with Left Trigger [F\' U F].',
      };
    }
    if (step.id === 'yellow_cross') {
      return {
        titleBg: 'Лице ↻ → Десен тригер → Лице ↺ [F (R U R\' U\') F\']',
        titleEn: 'Front ↻ → Right Trigger → Front ↺ [F (R U R\' U\') F\']',
        descBg: 'Сваляш лицевата стена по часовника (F) → изпълняваш познатия Десен тригер (R U R\' U\') → връщаш лицевата стена обратно (F\'). Изключително лесно!',
        descEn: 'Rotate front clockwise (F) → execute the familiar Right Trigger (R U R\' U\') → rotate front counter-clockwise (F\'). Super easy!',
      };
    }
    if (step.id === 'align_yellow_edges') {
      return {
        titleBg: 'Размяна на съседни ръбове [R U R\' U R U2 R\' U]',
        titleEn: 'Edge Alignment Algorithm [R U R\' U R U2 R\' U]',
        descBg: '⬆️ Вдигаш десния → ⬅️ Горният бяга наляво → ⬇️ Сваляш десния → ⬅️ Горният продължава → ⬆️ Вдигаш десния → 🔄 Двойно завъртане 180° → ⬇️ Сваляш → ⬅️ Довършваш с U!',
        descEn: '⬆️ Right up → ⬅️ Top left → ⬇️ Right down → ⬅️ Top left again → ⬆️ Right up → 🔄 Double turn 180° → ⬇️ Down → ⬅️ Align with U!',
      };
    }
    if (step.id === 'position_yellow_corners') {
      return {
        titleBg: 'Алгоритъм на Никлас (Пермутация на върхове) [U R U\' L\' U R\' U\' L]',
        titleEn: 'Niklas Corner Permutation [U R U\' L\' U R\' U\' L]',
        descBg: '⬅️ Горна наляво → ⬆️ Дясна нагоре → ➡️ Горна надясно → ⬆️ Лява нагоре → ⬅️ Връщаш горната → ⬇️ Дясна надолу → ➡️ Връщаш горната → ⬇️ Лява надолу. Перфектно циклира 3 върха!',
        descEn: '⬅️ Top left → ⬆️ Right up → ➡️ Top right → ⬆️ Left up → ⬅️ Undo top → ⬇️ Right down → ➡️ Undo top → ⬇️ Left down. Pure 3-cycle of corners!',
      };
    }
    if (step.id === 'orient_yellow_corners_solved') {
      return {
        titleBg: 'Комутатор за върхове [R\' D\' R D]',
        titleEn: 'Corner Commutator [R\' D\' R D]',
        descBg: '⬇️ Дясна надолу → ⬅️ Долна наляво → ⬆️ Дясна нагоре → ➡️ Долна надясно. Повтаряш 2 или 4 пъти, докато жълтото отиде отгоре. Не върти кубчето — завъртай само горната страна с U за следващия ъгъл!',
        descEn: '⬇️ Right down → ⬅️ Bottom left → ⬆️ Right up → ➡️ Bottom right. Repeat 2 or 4 times until yellow is UP. Never rotate the cube — turn only the U face for the next corner!',
      };
    }
    return null;
  });

  prevStep(): void {
    if (this.currentStepIndex() > 0) {
      this.stopAutoPlay();
      this.currentStepIndex.update((i) => i - 1);
      this.isStepExpanded.set(true);
      this.selectedCaseIndex.set(0);
      this.currentMoveIndex.set(0);
      this.showMathNote.set(false);
      this.practiceFeedback.set(null);
      this.setupPracticeCase();
    }
  }

  nextStep(): void {
    if (this.currentStepIndex() < this.steps.length - 1) {
      this.stopAutoPlay();
      this.currentStepIndex.update((i) => i + 1);
      this.isStepExpanded.set(true);
      this.selectedCaseIndex.set(0);
      this.currentMoveIndex.set(0);
      this.showMathNote.set(false);
      this.practiceFeedback.set(null);
      this.setupPracticeCase();
    }
  }

  selectStep(index: number): void {
    this.stopAutoPlay();
    this.currentStepIndex.set(index);
    this.isStepExpanded.set(true);
    this.selectedCaseIndex.set(0);
    this.currentMoveIndex.set(0);
    this.showMathNote.set(false);
    this.practiceFeedback.set(null);
    this.setupPracticeCase();
  }

  toggleStepAccordion(index: number): void {
    if (this.currentStepIndex() === index) {
      this.stopAutoPlay();
      this.isStepExpanded.update((open) => !open);
      return;
    }
    this.selectStep(index);
  }

  selectCase(index: number): void {
    this.stopAutoPlay();
    this.selectedCaseIndex.set(index);
    this.currentMoveIndex.set(0);
    this.practiceFeedback.set(null);
  }

  toggleMathNote(): void {
    this.showMathNote.update((v) => !v);
  }

  toggleNotationGuide(): void {
    this.showNotationGuide.update((v) => !v);
  }

  togglePracticeMode(): void {
    this.isPracticeMode.update((v) => !v);
    this.practiceFeedback.set(null);
  }

  toggleSolver(): void {
    if (this.showSolver()) {
      this.showSolver.set(false);
      return;
    }
    const res = this.cubeStateService.solveCurrentCube();
    this.solveResult.set(res);
    this.showSolver.set(true);
  }

  jumpToStage(stageIdOrNumber: string | number): void {
    this.showSolver.set(false);
    const idx =
      typeof stageIdOrNumber === 'string'
        ? this.steps.findIndex((s) => s.id === stageIdOrNumber)
        : stageIdOrNumber - 1;
    if (idx >= 0 && idx < this.steps.length) {
      this.selectStep(idx);
    }
  }

  setPlaybackSpeed(speed: number): void {
    this.playbackSpeed.set(speed);
  }

  /**
   * Set up the exact practice position on the 3D cube for the selected case/step.
   * Resets 3D cube and physically applies the setup moves instantly.
   */
  setupPracticeCase(): void {
    this.stopAutoPlay();
    const curCase = this.currentCase();
    const curStep = this.currentStep();

    // Priority: case setupMoves (including explicit '') -> step setupAlgorithm -> algebraic inverse
    const setupSeq =
      curCase?.setupMoves !== undefined
        ? curCase.setupMoves
        : curStep.setupAlgorithm || RubikGroupAlgebra.invertAlgorithm(this.activeAlgorithm());

    const label = this.isBg
      ? `Позиция: ${curCase ? curCase.nameBg : curStep.titleBg}`
      : `Setup: ${curCase ? curCase.name : curStep.title}`;

    this.cubeStateService.setupPracticePosition(setupSeq, label);
    this.currentMoveIndex.set(0);

    this.practiceFeedback.set({
      success: true,
      message: this.isBg
        ? '🎯 Позицията за упражнение е заредена на 3D куба! Натиснете "Следващ ход" (⏭️) или пуснете авто-плей (▶️).'
        : '🎯 Practice position loaded on 3D cube! Click "Next Move" (⏭️) or play auto-play (▶️).',
    });
  }

  /**
   * Execute the next single move in the step's algorithm sequence.
   */
  executeNextMove(): void {
    if (this.isAnimating()) return;
    const moves = this.currentStepMoves();
    const curIdx = this.currentMoveIndex();

    if (curIdx >= moves.length) {
      this.practiceFeedback.set({
        success: true,
        message: this.isBg
          ? '🎉 Всички ходове за тази ситуация са изпълнени!'
          : '🎉 All moves for this case have been executed!',
      });
      return;
    }

    const move = moves[curIdx];
    this.cubeStateService.applyMove(move, () => {
      const nextIdx = curIdx + 1;
      this.currentMoveIndex.set(nextIdx);

      if (nextIdx >= moves.length) {
        this.completedSteps.update((set) => {
          const next = new Set(set);
          next.add(this.currentStepIndex());
          return next;
        });

        this.practiceFeedback.set({
          success: true,
          message: this.isBg
            ? '✨ Браво! Алгоритъмът беше завършен успешно. Натиснете "Следваща стъпка"!'
            : '✨ Great job! Algorithm completed successfully. Proceed to next step!',
        });
      }
    });
  }

  /**
   * Undo/revert the previous move in the sequence.
   */
  executePrevMove(): void {
    if (this.isAnimating()) return;
    const curIdx = this.currentMoveIndex();
    if (curIdx <= 0) return;

    const moves = this.currentStepMoves();
    const move = moves[curIdx - 1];
    const invertedMove = RubikGroupAlgebra.invertAlgorithm(move) as StandardMove;

    this.cubeStateService.applyMove(invertedMove, () => {
      this.currentMoveIndex.update((i) => Math.max(0, i - 1));
      this.practiceFeedback.set(null);
    });
  }

  /**
   * Toggle auto-play through the algorithm.
   */
  toggleAutoPlay(): void {
    if (this.isAutoPlaying()) {
      this.stopAutoPlay();
    } else {
      this.startAutoPlay();
    }
  }

  private startAutoPlay(): void {
    if (this.currentStepMoves().length === 0) return;

    if (this.currentMoveIndex() >= this.currentStepMoves().length) {
      this.setupPracticeCase();
      setTimeout(() => this.runAutoPlayStep(), 350);
    } else {
      this.runAutoPlayStep();
    }
    this.isAutoPlaying.set(true);
  }

  private runAutoPlayStep(): void {
    if (!this.isAutoPlaying()) return;

    if (this.currentMoveIndex() >= this.currentStepMoves().length) {
      this.stopAutoPlay();
      return;
    }

    const moves = this.currentStepMoves();
    const move = moves[this.currentMoveIndex()];

    this.cubeStateService.applyMove(move, () => {
      const nextIdx = this.currentMoveIndex() + 1;
      this.currentMoveIndex.set(nextIdx);

      if (nextIdx >= moves.length) {
        this.completedSteps.update((set) => new Set(set).add(this.currentStepIndex()));
        this.practiceFeedback.set({
          success: true,
          message: this.isBg
            ? '✨ Алгоритъмът завърши с успех!'
            : '✨ Algorithm finished successfully!',
        });
        this.stopAutoPlay();
      } else if (this.isAutoPlaying()) {
        const delay = Math.round(550 / this.playbackSpeed());
        this.autoPlayTimer = setTimeout(() => {
          this.runAutoPlayStep();
        }, delay);
      }
    });
  }

  stopAutoPlay(): void {
    this.isAutoPlaying.set(false);
    if (this.autoPlayTimer) {
      clearTimeout(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
  }

  /**
   * Execute entire algorithm at once with 3D animation.
   */
  onExecuteAlgorithm(): void {
    const algo = this.activeAlgorithm().trim();
    if (!algo || this.currentStepMoves().length === 0) return;

    const stepIdx = this.currentStepIndex();
    this.isStepExecuting.set(true);
    this.stopAutoPlay();

    this.cubeStateService.applyAlgorithm({
      algo,
      onComplete: () => {
        this.isStepExecuting.set(false);
        this.currentMoveIndex.set(this.currentStepMoves().length);
        this.completedSteps.update((set) => {
          const next = new Set(set);
          next.add(stepIdx);
          return next;
        });
        this.practiceFeedback.set({
          success: true,
          message: this.isBg
            ? 'Алгоритъмът беше приложен напълно върху 3D куба!'
            : 'Algorithm executed completely on the 3D cube!',
        });
      },
    });
  }

  /**
   * Handle user clicking a manual move button in "Опитай сам" mode.
   */
  onManualMove(move: StandardMove): void {
    if (this.isAnimating()) return;

    const moves = this.currentStepMoves();
    const expectedMove = moves[this.currentMoveIndex()];

    this.cubeStateService.applyMove(move, () => {
      if (move === expectedMove) {
        const nextIdx = this.currentMoveIndex() + 1;
        this.currentMoveIndex.set(nextIdx);

        if (nextIdx >= moves.length) {
          this.completedSteps.update((set) => new Set(set).add(this.currentStepIndex()));
          this.practiceFeedback.set({
            success: true,
            message: this.isBg
              ? '🎉 БРАВО! Изпълнихте целия алгоритъм самостоятелно без грешка!'
              : '🎉 AWESOME! You successfully executed the entire algorithm on your own!',
          });
        } else {
          this.practiceFeedback.set({
            success: true,
            message: this.isBg
              ? `✓ Верен ход ${move}! Следващ ход: ${moves[nextIdx]}`
              : `✓ Correct move ${move}! Next move: ${moves[nextIdx]}`,
          });
        }
      } else {
        this.practiceFeedback.set({
          success: false,
          message: this.isBg
            ? `⚠️ Натиснахте ${move}, а очакваният ход по алгоритъма беше ${expectedMove || 'друг'}. Можете да натиснете "⏮️ Отмени" или да презаредите позицията.`
            : `⚠️ You played ${move}, but expected move was ${expectedMove || 'different'}. Click "⏮️ Undo" or reload case.`,
        });
      }
    });
  }

  onReset(): void {
    this.stopAutoPlay();
    this.currentMoveIndex.set(0);
    this.practiceFeedback.set(null);
    this.cubeStateService.reset();
  }
}
