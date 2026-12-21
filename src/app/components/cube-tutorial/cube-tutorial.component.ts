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
import { SolverWorkerService, type SolveHandle } from '../../services/solver-worker.service';
import {
  TUTORIAL_STEPS,
  TutorialStep,
  TutorialCase,
  RubikGroupAlgebra,
  FACE_COLORS,
} from '../../math/group-algebra';
import { type SolveResult } from '../../math/cube-solver';
import { FaceName, StandardMove } from '../../types/cube';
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
  R: {
    code: 'R',
    arrow: '⬆️',
    nameBg: 'Дясна нагоре',
    nameEn: 'Right Up',
    actionBg: 'Завъртете дясната страна на 90° нагоре (по часовника)',
    actionEn: 'Rotate right face 90° upwards (clockwise)',
  },
  "R'": {
    code: "R'",
    arrow: '⬇️',
    nameBg: 'Дясна надолу',
    nameEn: 'Right Down',
    actionBg: 'Завъртете дясната страна на 90° надолу (обратно)',
    actionEn: 'Rotate right face 90° downwards (counter-clockwise)',
  },
  U: {
    code: 'U',
    arrow: '⬅️',
    nameBg: 'Горна наляво',
    nameEn: 'Up Left',
    actionBg: 'Завъртете горната страна на 90° наляво (по часовника)',
    actionEn: 'Rotate top face 90° to the left (clockwise)',
  },
  "U'": {
    code: "U'",
    arrow: '➡️',
    nameBg: 'Горна надясно',
    nameEn: 'Up Right',
    actionBg: 'Завъртете горната страна на 90° надясно (обратно)',
    actionEn: 'Rotate top face 90° to the right (counter-clockwise)',
  },
  F: {
    code: 'F',
    arrow: '↻',
    nameBg: 'Лице по часовника',
    nameEn: 'Front Clockwise',
    actionBg: 'Завъртете предната страна на 90° по часовника',
    actionEn: 'Rotate front face 90° clockwise',
  },
  "F'": {
    code: "F'",
    arrow: '↺',
    nameBg: 'Лице обратно',
    nameEn: 'Front Counter',
    actionBg: 'Завъртете предната страна на 90° обратно на часовника',
    actionEn: 'Rotate front face 90° counter-clockwise',
  },
  L: {
    code: 'L',
    arrow: '⬇️',
    nameBg: 'Лява надолу',
    nameEn: 'Left Down',
    actionBg: 'Завъртете лявата страна на 90° надолу (по часовника)',
    actionEn: 'Rotate left face 90° downwards (clockwise)',
  },
  "L'": {
    code: "L'",
    arrow: '⬆️',
    nameBg: 'Лява нагоре',
    nameEn: 'Left Up',
    actionBg: 'Завъртете лявата страна на 90° нагоре (обратно)',
    actionEn: 'Rotate left face 90° upwards (counter-clockwise)',
  },
  D: {
    code: 'D',
    arrow: '➡️',
    nameBg: 'Долна надясно',
    nameEn: 'Down Right',
    actionBg: 'Завъртете долната страна на 90° надясно (по часовника)',
    actionEn: 'Rotate bottom face 90° to the right (clockwise)',
  },
  "D'": {
    code: "D'",
    arrow: '⬅️',
    nameBg: 'Долна наляво',
    nameEn: 'Down Left',
    actionBg: 'Завъртете долната страна на 90° наляво (обратно)',
    actionEn: 'Rotate bottom face 90° to the left (counter-clockwise)',
  },
  B: {
    code: 'B',
    arrow: '↺',
    nameBg: 'Задна страна',
    nameEn: 'Back Clockwise',
    actionBg: 'Завъртете задната страна на 90° по часовника',
    actionEn: 'Rotate back face 90° clockwise',
  },
  "B'": {
    code: "B'",
    arrow: '↻',
    nameBg: 'Задна обратно',
    nameEn: 'Back Counter',
    actionBg: 'Завъртете задната страна на 90° обратно на часовника',
    actionEn: 'Rotate back face 90° counter-clockwise',
  },
  R2: {
    code: 'R2',
    arrow: '🔄',
    nameBg: 'Дясна 180°',
    nameEn: 'Right Double (180°)',
    actionBg: 'Завъртете десния слой на 180° (два пъти)',
    actionEn: 'Rotate right face 180° (two quarter turns)',
  },
  U2: {
    code: 'U2',
    arrow: '🔄',
    nameBg: 'Горна 180°',
    nameEn: 'Up Double (180°)',
    actionBg: 'Завъртете горния слой на 180° (два пъти)',
    actionEn: 'Rotate top face 180° (two quarter turns)',
  },
  F2: {
    code: 'F2',
    arrow: '🔄',
    nameBg: 'Лице 180°',
    nameEn: 'Front Double (180°)',
    actionBg: 'Завъртете предния слой на 180° (два пъти)',
    actionEn: 'Rotate front face 180° (two quarter turns)',
  },
  D2: {
    code: 'D2',
    arrow: '🔄',
    nameBg: 'Долна 180°',
    nameEn: 'Down Double (180°)',
    actionBg: 'Завъртете долния слой на 180° (два пъти)',
    actionEn: 'Rotate bottom face 180° (two quarter turns)',
  },
  L2: {
    code: 'L2',
    arrow: '🔄',
    nameBg: 'Лява 180°',
    nameEn: 'Left Double (180°)',
    actionBg: 'Завъртете левия слой на 180° (два пъти)',
    actionEn: 'Rotate left face 180° (two quarter turns)',
  },
  B2: {
    code: 'B2',
    arrow: '🔄',
    nameBg: 'Задна 180°',
    nameEn: 'Back Double (180°)',
    actionBg: 'Завъртете задния слой на 180° (два пъти)',
    actionEn: 'Rotate back face 180° (two quarter turns)',
  },
};

export type TutorialFrontFace = 'F' | 'R' | 'B' | 'L';

const FRONT_FACE_MOVE_MAP: Record<TutorialFrontFace, Record<FaceName, FaceName>> = {
  F: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
  R: { U: 'U', D: 'D', F: 'R', R: 'B', B: 'L', L: 'F' },
  B: { U: 'U', D: 'D', F: 'B', R: 'L', B: 'F', L: 'R' },
  L: { U: 'U', D: 'D', F: 'L', R: 'F', B: 'R', L: 'B' },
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
  private readonly solverWorker = inject(SolverWorkerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly language = this.languageService.language;
  readonly t = this.languageService.t;
  readonly isAnimating = this.cubeStateService.isAnimating;

  readonly steps = TUTORIAL_STEPS;
  readonly currentStepIndex = signal<number>(0);
  readonly selectedCaseIndex = signal<number>(0);
  readonly selectedFrontFace = signal<TutorialFrontFace>('F');
  readonly currentMoveIndex = signal<number>(0);

  readonly frontFaceOptions: readonly {
    face: TutorialFrontFace;
    color: string;
    labelBg: string;
    labelEn: string;
  }[] = [
    { face: 'F', color: FACE_COLORS.F, labelBg: 'Зелена', labelEn: 'Green' },
    { face: 'R', color: FACE_COLORS.R, labelBg: 'Червена', labelEn: 'Red' },
    { face: 'B', color: FACE_COLORS.B, labelBg: 'Синя', labelEn: 'Blue' },
    { face: 'L', color: FACE_COLORS.L, labelBg: 'Оранжева', labelEn: 'Orange' },
  ];

  readonly isStepExecuting = signal<boolean>(false);
  readonly isStepExpanded = signal<boolean>(false);
  readonly completedSteps = signal<Set<number>>(new Set());
  readonly showMathNote = signal<boolean>(false);

  // Advanced learning tools
  readonly isAutoPlaying = signal<boolean>(false);
  readonly playbackSpeed = signal<number>(1);
  readonly isPracticeMode = signal<boolean>(false);
  readonly showHint = signal<boolean>(true);
  readonly showNotationGuide = signal<boolean>(false);
  readonly showSolver = signal<boolean>(false);
  readonly isSolving = signal<boolean>(false);
  readonly solveResult = signal<SolveResult | null>(null);
  readonly practiceFeedback = signal<{ success: boolean; message: string } | null>(null);
  readonly manualCompleted = signal<boolean>(false);

  private autoPlayTimer: ReturnType<typeof setTimeout> | null = null;
  private solveHandle: SolveHandle | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearPendingSolve();
      this.stopAutoPlay();
    });
  }

  private clearPendingSolve(): void {
    if (this.solveHandle !== null) {
      this.solveHandle.cancel();
      this.solveHandle = null;
    }
  }

  // Quick move buttons for interactive manual practice
  readonly manualMoveKeys: StandardMove[] = [
    'R',
    "R'",
    'U',
    "U'",
    'F',
    "F'",
    'L',
    "L'",
    'D',
    "D'",
    'B',
    "B'",
    'R2',
    'U2',
    'F2',
    'L2',
    'B2',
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

  readonly supportsFrontFaceSelector = computed<boolean>(() => {
    const id = this.currentStep().id;
    return (
      id === 'white_daisy' ||
      id === 'white_cross' ||
      id === 'first_layer_corners' ||
      id === 'second_layer_edges' ||
      id === 'yellow_cross' ||
      id === 'yellow_face' ||
      id === 'position_yellow_corners' ||
      id === 'orient_yellow_corners_solved'
    );
  });

  readonly activeAlgorithm = computed<string>(() => {
    const step = this.currentStep();
    const activeCase = this.currentCase();
    const rawAlgo = activeCase ? activeCase.algorithm : step.algorithm;
    if (this.supportsFrontFaceSelector()) {
      return this.remapAlgorithmForFrontFace(rawAlgo, this.selectedFrontFace());
    }
    return rawAlgo;
  });

  remapAlgorithmForFrontFace(algo: string, frontFace: TutorialFrontFace): string {
    const trimmed = algo.trim();
    if (!trimmed || frontFace === 'F') return trimmed;
    const faceMap = FRONT_FACE_MOVE_MAP[frontFace];
    return trimmed
      .split(/\s+/)
      .map((token) => {
        const face = token[0] as FaceName;
        const mappedFace = faceMap[face];
        return mappedFace ? mappedFace + token.slice(1) : token;
      })
      .join(' ');
  }

  getCaseAlgorithm(c: TutorialCase): string {
    if (this.supportsFrontFaceSelector()) {
      return this.remapAlgorithmForFrontFace(c.algorithm, this.selectedFrontFace());
    }
    return c.algorithm;
  }

  selectFrontFace(face: TutorialFrontFace): void {
    this.stopAutoPlay();
    this.selectedFrontFace.set(face);
    this.currentMoveIndex.set(0);
    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);
    this.cubeStateService.focusCameraFace(face);
  }

  alignTopLayerMove(move: 'U' | "U'"): void {
    if (this.isAnimating()) return;
    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);
    this.cubeStateService.applyMove(move);
  }

  readonly currentStepMoves = computed<StandardMove[]>(() => {
    return this.activeAlgorithm().split(' ').filter(Boolean) as StandardMove[];
  });

  readonly progressPercent = computed<number>(() => {
    return Math.round(((this.currentStepIndex() + 1) / this.steps.length) * 100);
  });

  readonly isStepCompleted = computed<boolean>(() => {
    return (
      this.currentMoveIndex() >= this.currentStepMoves().length &&
      this.currentStepMoves().length > 0
    );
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

  readonly currentOrientationGuide = computed<{
    icon: string;
    textBg: string;
    textEn: string;
  } | null>(() => {
    const step = this.currentStep();
    const c = this.currentCase();
    const cId = c?.id;

    if (this.supportsFrontFaceSelector()) {
      return null;
    }

    if (step.id === 'first_layer_corners') {
      return {
        icon: '⚪',
        textBg:
          'БЯЛАТА стена е отдолу (D). Завъртете горния слой така, че бялото ъгълче да застане горе-вдясно точно над целевия си слот.',
        textEn:
          'WHITE face on bottom (D). Turn top layer so white corner is top-right directly above target slot.',
      };
    }

    if (step.id === 'second_layer_edges') {
      return {
        icon: '🟧',
        textBg:
          'БЯЛОТО е отдолу (D), ЖЪЛТОТО е отгоре (U). Напаснете цвета на предния ръб с предния център (прави буква „Т“).',
        textEn:
          'WHITE on bottom (D), YELLOW on top (U). Match front edge color with front center (forms a "T").',
      };
    }

    if (step.id === 'yellow_cross') {
      if (cId === 'l_shape') {
        return {
          icon: '↖️',
          textBg:
            'ЖЪЛТОТО е отгоре (U). Дръжте малката жълта стрелка горе-вляво (на 9 и 12 часа ↖️), сочеща нагоре и наляво.',
          textEn: "YELLOW on top (U). Hold yellow L-shape in top-left (9 and 12 o'clock ↖️).",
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
        textBg:
          'ЖЪЛТОТО е отгоре (U). При единична точка изпълнете формулата веднъж от произволна страна.',
        textEn: 'YELLOW on top (U). For a single dot, execute the formula from any angle.',
      };
    }

    if (step.id === 'align_yellow_edges') {
      if (cId === 'adjacent_swap') {
        return {
          icon: '🔄',
          textBg:
            'ЖЪЛТОТО е отгоре (U). Дръжте двата съвпадащи ръба отзад (B) и отдясно (R). Алгоритъмът ще размени предния и левия!',
          textEn:
            'YELLOW on top (U). Hold two matching edges at Back (B) and Right (R). Algorithm swaps Front and Left!',
        };
      }
      if (cId === 'opposite_swap') {
        return {
          icon: '↔️',
          textBg:
            'ЖЪЛТОТО е отгоре (U). При срещуположни съвпадащи ръбове изпълнете алгоритъма веднъж, за да станат съседни.',
          textEn:
            'YELLOW on top (U). For opposite matching edges, execute algorithm once to get adjacent matching edges.',
        };
      }
      return {
        icon: '✓',
        textBg:
          'ЖЪЛТОТО е отгоре (U). Всички 4 ръба съвпадат със страничните центрове — преминете към Стъпка 6!',
        textEn: 'YELLOW on top (U). All 4 edges match their centers — proceed to Step 6!',
      };
    }

    if (step.id === 'position_yellow_corners') {
      if (cId === 'one_corner_correct') {
        return {
          icon: '🎯',
          textBg:
            'ЖЪЛТОТО е отгоре (U). Дръжте правилния връх отпред-вдясно (UFR). Алгоритъмът циклира останалите 3 върха.',
          textEn:
            'YELLOW on top (U). Hold the correct corner at Front-Right (UFR). Algorithm cycles the other 3 corners.',
        };
      }
      return {
        icon: '🔍',
        textBg:
          'ЖЪЛТОТО е отгоре (U). Ако няма нито един верен връх, изпълнете от произволна страна; след това ще има 1 верен връх.',
        textEn:
          'YELLOW on top (U). If no corners in place, execute from any side; then 1 corner will be in place.',
      };
    }

    if (step.id === 'orient_yellow_corners_solved') {
      if (cId === 'next_corner') {
        return {
          icon: '👆',
          textBg:
            "Не въртете целия куб! Завъртете САМО горния слой (U' / U), за да вкарате следващия обърнат ъгъл отпред-вдясно (UFR).",
          textEn:
            "Do NOT rotate the whole cube! Turn ONLY the top face (U' / U) to bring the next twisted corner into UFR.",
        };
      }
      return {
        icon: '🏆',
        textBg:
          "ЖЪЛТОТО е отгоре (U). Дръжте ненареден връх отпред-вдясно (UFR) и повтаряйте R' D' R D, докато жълтото отиде отгоре. Въртете САМО горната страна (U) за следващия връх!",
        textEn:
          "YELLOW on top (U). Hold unsolved corner at Front-Right (UFR) and repeat R' D' R D until yellow faces Up. Turn ONLY the U face to bring next corner!",
      };
    }

    return {
      icon: '🧭',
      textBg: 'Дръжте бялото отдолу, жълтото отгоре.',
      textEn: 'Hold white on bottom, yellow on top.',
    };
  });

  readonly currentMnemonic = computed<{
    titleBg: string;
    titleEn: string;
    descBg: string;
    descEn: string;
  } | null>(() => {
    const step = this.currentStep();
    if (step.id === 'first_layer_corners') {
      return {
        titleBg: "Десен тригер (Sexy Move) [R U R' U']",
        titleEn: "Right Trigger (Sexy Move) [R U R' U']",
        descBg:
          '⬆️ Вдигаш дясното → ⬅️ Горната бяга наляво → ⬇️ Връщаш дясното → ➡️ Горната се връща. Повтори 1 до 5 пъти, докато бялото слезе долу!',
        descEn:
          '⬆️ Right up → ⬅️ Top left → ⬇️ Right down → ➡️ Top right. Repeat 1 to 5 times until white faces down!',
      };
    }
    if (step.id === 'second_layer_edges') {
      const seq = this.activeAlgorithm();
      const tokens = seq.split(' ');
      const [u1, t1, t2, t3, u2, s1, s2, s3] = tokens;
      const isLeft = this.currentCase()?.id === 'insert_left';
      return {
        titleBg: isLeft
          ? `${u1} · Ляв тригер [${t1} ${t2} ${t3}] → ${u2} · Десен [${s1} ${s2} ${s3}]`
          : `${u1} · Десен тригер [${t1} ${t2} ${t3}] → ${u2} · Ляв [${s1} ${s2} ${s3}]`,
        titleEn: isLeft
          ? `${u1} · Left Trigger [${t1} ${t2} ${t3}] → ${u2} · Right [${s1} ${s2} ${s3}]`
          : `${u1} · Right Trigger [${t1} ${t2} ${t3}] → ${u2} · Left [${s1} ${s2} ${s3}]`,
        descBg:
          'Забележка: предната стена се сменя след първия тригер! Първо изкарвате бялото ъгълче горе, после го връщате със съседния тригер.',
        descEn:
          'Notice the active front face changes after moving UP: trigger on front, then switch to adjacent face for the second trigger!',
      };
    }
    if (step.id === 'yellow_cross') {
      const seq = this.remapAlgorithmForFrontFace("F R U R' U' F'", this.selectedFrontFace());
      const [fMove, r1, u1, r2, u2, fBack] = seq.split(' ');
      return {
        titleBg: `Предна ${fMove} → Десен тригер [${r1} ${u1} ${r2}] → ${u2} ${fBack}`,
        titleEn: `Front ${fMove} → Right Trigger [${r1} ${u1} ${r2}] → ${u2} ${fBack}`,
        descBg: `Завъртате предната стена (${fMove}) → правите Десен тригер (${r1} ${u1} ${r2}) → завършвате с ${u2} ${fBack}. Повтаряйте до жълт кръст!`,
        descEn: `Turn front (${fMove}) → perform the Right Trigger (${r1} ${u1} ${r2}) → finish with ${u2} ${fBack}. Repeat until cross appears!`,
      };
    }
    if (step.id === 'yellow_face') {
      const seq = this.remapAlgorithmForFrontFace("R U R' U R U2 R'", this.selectedFrontFace());
      const [r1, u1, r2, u2, r3, u2b, r4] = seq.split(' ');
      return {
        titleBg: `Десен тригер [${r1} ${u1} ${r2}] → ${u2} ${r3} ${u2b} ${r4}`,
        titleEn: `Right Trigger [${r1} ${u1} ${r2}] → ${u2} ${r3} ${u2b} ${r4}`,
        descBg: `Следете предния-ляв ъгъл, направете Десен тригер (${r1} ${u1} ${r2}) и довършете с ${u2} ${r3} ${u2b} ${r4}, докато цялата горна стена стане жълта.`,
        descEn: `Track the front-left corner, run Right Trigger (${r1} ${u1} ${r2}), then finish with ${u2} ${r3} ${u2b} ${r4} until the yellow face appears.`,
      };
    }
    if (step.id === 'align_yellow_edges') {
      return {
        titleBg: "Размяна на съседни ръбове [R U R' U R U2 R' U]",
        titleEn: "Edge Alignment Algorithm [R U R' U R U2 R' U]",
        descBg:
          '⬆️ Вдигаш десния → ⬅️ Горният бяга наляво → ⬇️ Сваляш десния → ⬅️ Горният продължава → ⬆️ Вдигаш десния → 🔄 Двойно завъртане 180° → ⬇️ Сваляш → ⬅️ Довършваш с U!',
        descEn:
          '⬆️ Right up → ⬅️ Top left → ⬇️ Right down → ⬅️ Top left again → ⬆️ Right up → 🔄 Double turn 180° → ⬇️ Down → ⬅️ Align with U!',
      };
    }
    if (step.id === 'position_yellow_corners') {
      const seq = this.remapAlgorithmForFrontFace(
        "L' U R U' L U R' R U R' U R U2 R'",
        this.selectedFrontFace(),
      );
      const part1 = seq.split(' ').slice(0, 7).join(' ');
      const part2 = seq.split(' ').slice(7).join(' ');
      return {
        titleBg: `[${part1}] + [${part2}]`,
        titleEn: `[${part1}] + [${part2}]`,
        descBg: `Първо размествате ъглите (${part1}) → след това връщате жълтото лице със Sune (${part2}). При 2 съвпадащи ъгъла ги дръжте отляво!`,
        descEn: `First swap corners (${part1}) → then restore the yellow face with Sune (${part2}). Keep matching corners on the left!`,
      };
    }
    if (step.id === 'orient_yellow_corners_solved') {
      const seq = this.remapAlgorithmForFrontFace(
        "F2 U L R' F2 L' R U F2",
        this.selectedFrontFace(),
      );
      const tokens = seq.split(' ');
      const part1 = tokens.slice(0, 4).join(' ');
      const part2 = tokens.slice(4).join(' ');
      return {
        titleBg: `[${part1}] → [${part2}]`,
        titleEn: `[${part1}] → [${part2}]`,
        descBg:
          'Дръжте готовата стена ОТЗАД (или коя да е стена отзад, ако няма готова) и изпълнете последователността до пълно нареждане.',
        descEn:
          'Keep the solved face at the BACK (or any face if none solved yet) and run the sequence until solved.',
      };
    }
    return null;
  });

  prevStep(): void {
    if (this.currentStepIndex() > 0) {
      this.selectStep(this.currentStepIndex() - 1);
    }
  }

  nextStep(): void {
    if (this.currentStepIndex() < this.steps.length - 1) {
      this.selectStep(this.currentStepIndex() + 1);
    }
  }

  selectStep(index: number): void {
    if (index < 0 || index >= this.steps.length) return;
    this.stopAutoPlay();
    this.currentStepIndex.set(index);
    this.isStepExpanded.set(true);
    this.selectedCaseIndex.set(0);
    this.currentMoveIndex.set(0);
    this.showMathNote.set(false);
    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);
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
    this.manualCompleted.set(false);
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
      this.clearPendingSolve();
      this.isSolving.set(false);
      this.showSolver.set(false);
      return;
    }

    this.clearPendingSolve();
    this.solveResult.set(null);
    this.isSolving.set(true);
    this.showSolver.set(true);

    this.solveHandle = this.solverWorker.solveAsync(
      this.cubeStateService.cubeState(),
      (res) => {
        this.solveHandle = null;
        if (!this.showSolver()) {
          this.isSolving.set(false);
          return;
        }
        this.solveResult.set(res);
        this.isSolving.set(false);
      },
      () => {
        this.solveHandle = null;
        this.isSolving.set(false);
      },
    );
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
    const rawSetupSeq =
      curCase?.setupMoves !== undefined
        ? curCase.setupMoves
        : curStep.setupAlgorithm || RubikGroupAlgebra.invertAlgorithm(this.activeAlgorithm());
    const setupSeq = this.supportsFrontFaceSelector()
      ? this.remapAlgorithmForFrontFace(rawSetupSeq, this.selectedFrontFace())
      : rawSetupSeq;

    const label = this.isBg
      ? `Позиция: ${curCase ? curCase.nameBg : curStep.titleBg}`
      : `Setup: ${curCase ? curCase.name : curStep.title}`;

    this.cubeStateService.setupPracticePosition(setupSeq, label);
    this.currentMoveIndex.set(0);
    this.manualCompleted.set(false);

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
      return;
    }

    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);

    const move = moves[curIdx];
    this.cubeStateService.applyMove(move, () => {
      const nextIdx = curIdx + 1;
      this.currentMoveIndex.set(nextIdx);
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
      this.manualCompleted.set(false);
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

    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);
    this.isAutoPlaying.set(true);

    if (this.currentMoveIndex() >= this.currentStepMoves().length) {
      this.setupPracticeCase();
      this.practiceFeedback.set(null);
      this.autoPlayTimer = setTimeout(() => this.runAutoPlayStep(), 350);
    } else {
      this.runAutoPlayStep();
    }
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
        this.practiceFeedback.set(null);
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

    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);
    this.isStepExecuting.set(true);
    this.stopAutoPlay();

    this.cubeStateService.applyAlgorithm({
      algo,
      onComplete: () => {
        this.isStepExecuting.set(false);
        this.currentMoveIndex.set(this.currentStepMoves().length);
        this.practiceFeedback.set(null);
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
          this.manualCompleted.set(true);
          this.completedSteps.update((set) => new Set(set).add(this.currentStepIndex()));
          this.practiceFeedback.set({
            success: true,
            message: this.isBg
              ? '🎉 БРАВО! Изпълнихте целия алгоритъм самостоятелно без грешка!'
              : '🎉 AWESOME! You successfully executed the entire algorithm on your own!',
          });
        } else {
          this.manualCompleted.set(false);
          this.practiceFeedback.set({
            success: true,
            message: this.isBg
              ? `✓ Верен ход ${move}! Следващ ход: ${moves[nextIdx]}`
              : `✓ Correct move ${move}! Next move: ${moves[nextIdx]}`,
          });
        }
      } else {
        this.manualCompleted.set(false);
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
    this.selectedFrontFace.set('F');
    this.currentMoveIndex.set(0);
    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);
    this.cubeStateService.reset();
    this.cubeStateService.focusCameraFace('F');
  }
}
