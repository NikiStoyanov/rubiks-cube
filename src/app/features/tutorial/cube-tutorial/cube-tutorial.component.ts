import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { LanguageService } from '../../../core/i18n/language.service';
import {
  type TutorialCaseTranslation,
  type TutorialMoveCode,
  type TutorialStepTranslation,
} from '../../../core/i18n/translations.types';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { FACE_COLORS, RubikGroupAlgebra } from '../../../core/math/group-algebra';
import { type FaceName, type StandardMove } from '../../../core/models/cube.models';
import { CubeStepVisualComponent } from '../../../shared/components/cube-step-visual/cube-step-visual.component';
import {
  TUTORIAL_STEPS,
  type TutorialCaseDef,
  type TutorialStepDef,
} from '../data/tutorial-steps.data';

export interface MoveGuideDetail {
  readonly code: StandardMove;
  readonly arrow: string;
  readonly name: string;
  readonly action: string;
}

const MOVE_ARROWS: Record<TutorialMoveCode, string> = {
  R: '⬆️',
  "R'": '⬇️',
  U: '⬅️',
  "U'": '➡️',
  F: '↻',
  "F'": '↺',
  L: '⬇️',
  "L'": '⬆️',
  D: '➡️',
  "D'": '⬅️',
  B: '↺',
  "B'": '↻',
  R2: '🔄',
  U2: '🔄',
  F2: '🔄',
  D2: '🔄',
  L2: '🔄',
  B2: '🔄',
};

export type TutorialFrontFace = 'F' | 'R' | 'B' | 'L';

const FRONT_FACE_MOVE_MAP: Record<TutorialFrontFace, Record<FaceName, FaceName>> = {
  F: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
  R: { U: 'U', D: 'D', F: 'R', R: 'B', B: 'L', L: 'F' },
  B: { U: 'U', D: 'D', F: 'B', R: 'L', B: 'F', L: 'R' },
  L: { U: 'U', D: 'D', F: 'L', R: 'F', B: 'R', L: 'B' },
};

const TOP_LAYER_STEPS = new Set([
  'white_cross',
  'first_layer_corners',
  'second_layer_edges',
  'yellow_cross',
  'yellow_face',
  'position_yellow_corners',
]);

@Component({
  selector: 'app-cube-tutorial',
  imports: [CubeStepVisualComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cube-tutorial.component.html',
  styleUrl: './cube-tutorial.component.css',
})
export class CubeTutorialComponent {
  private readonly languageService = inject(LanguageService);
  private readonly cubeStateService = inject(CubeStateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly t = this.languageService.t;
  readonly isAnimating = this.cubeStateService.isAnimating;

  readonly steps = TUTORIAL_STEPS;
  readonly currentStepIndex = signal<number>(0);
  readonly selectedCaseIndex = signal<number>(0);
  readonly selectedFrontFace = signal<TutorialFrontFace>('F');
  readonly currentMoveIndex = signal<number>(0);

  readonly frontFaceOrder: readonly TutorialFrontFace[] = ['F', 'R', 'B', 'L'];
  readonly frontFaceOptions = computed(() => {
    const faces = this.t().faces;
    return this.frontFaceOrder.map((face) => ({
      face,
      color: FACE_COLORS[face],
      label: faces[face].colorName,
    }));
  });

  readonly isStepExecuting = signal<boolean>(false);
  readonly isStepExpanded = signal<boolean>(false);
  readonly completedSteps = signal<Set<number>>(new Set());
  readonly showMathNote = signal<boolean>(false);

  readonly isAutoPlaying = signal<boolean>(false);
  readonly playbackSpeed = signal<number>(1);
  readonly isPracticeMode = signal<boolean>(false);
  readonly showHint = signal<boolean>(true);
  readonly practiceFeedback = signal<{ success: boolean; message: string } | null>(null);
  readonly manualCompleted = signal<boolean>(false);

  private autoPlayTimer: ReturnType<typeof setTimeout> | null = null;

  readonly manualMoveKeys: readonly StandardMove[] = [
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

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopAutoPlay();
    });
  }

  readonly currentStep = computed<TutorialStepDef>(() => {
    return this.steps[this.currentStepIndex()] || this.steps[0];
  });

  readonly currentStepText = computed<TutorialStepTranslation>(() => {
    return this.t().tutorialSteps[this.currentStep().id];
  });

  readonly currentCase = computed<TutorialCaseDef | null>(() => {
    const cases = this.currentStep().cases;
    if (!cases || cases.length === 0) return null;
    return cases[this.selectedCaseIndex()] || cases[0];
  });

  readonly showTopLayerControls = computed<boolean>(() => {
    return TOP_LAYER_STEPS.has(this.currentStep().id);
  });

  readonly activeAlgorithm = computed<string>(() => {
    const step = this.currentStep();
    const activeCase = this.currentCase();
    const rawAlgo = activeCase ? activeCase.algorithm : step.algorithm;
    return this.remapAlgorithmForFrontFace(rawAlgo, this.selectedFrontFace());
  });

  readonly currentStepMoves = computed<StandardMove[]>(() => {
    return this.activeAlgorithm().split(' ').filter(Boolean) as StandardMove[];
  });

  readonly nextExpectedMove = computed<string>(() => {
    const moves = this.currentStepMoves();
    const idx = this.currentMoveIndex();
    return moves[idx] || '';
  });

  readonly currentMnemonic = computed<{ title: string; desc: string } | null>(() => {
    const step = this.currentStep();
    const mn = this.t().tutorialMnemonics;
    if (step.id === 'first_layer_corners') {
      return { title: mn.firstLayerTitle, desc: mn.firstLayerDesc };
    }
    if (step.id === 'second_layer_edges') {
      const tokens = this.activeAlgorithm().split(' ');
      const [u1, t1, t2, t3, u2, s1, s2, s3] = tokens;
      const tpl =
        this.currentCase()?.id === 'insert_left'
          ? mn.secondLayerLeftTitleTemplate
          : mn.secondLayerRightTitleTemplate;
      return {
        title: this.languageService.format(tpl, { u1, t1, t2, t3, u2, s1, s2, s3 }),
        desc: mn.secondLayerDesc,
      };
    }
    if (step.id === 'yellow_cross') {
      const seq = this.remapAlgorithmForFrontFace("F R U R' U' F'", this.selectedFrontFace());
      const [fMove, r1, u1, r2, u2, fBack] = seq.split(' ');
      const params = { fMove, r1, u1, r2, u2, fBack };
      return {
        title: this.languageService.format(mn.yellowCrossTitleTemplate, params),
        desc: this.languageService.format(mn.yellowCrossDescTemplate, params),
      };
    }
    if (step.id === 'yellow_face') {
      const seq = this.remapAlgorithmForFrontFace("R U R' U R U2 R'", this.selectedFrontFace());
      const [r1, u1, r2, u2, r3, u2b, r4] = seq.split(' ');
      const params = { r1, u1, r2, u2, r3, u2b, r4 };
      return {
        title: this.languageService.format(mn.yellowFaceTitleTemplate, params),
        desc: this.languageService.format(mn.yellowFaceDescTemplate, params),
      };
    }
    if (step.id === 'position_yellow_corners') {
      const seq = this.remapAlgorithmForFrontFace(
        "L' U R U' L U R' R U R' U R U2 R'",
        this.selectedFrontFace(),
      );
      const tokens = seq.split(' ');
      const part1 = tokens.slice(0, 7).join(' ');
      const part2 = tokens.slice(7).join(' ');
      return {
        title: `[${part1}] + [${part2}]`,
        desc: this.languageService.format(mn.positionCornersDescTemplate, { part1, part2 }),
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
        title: `[${part1}] → [${part2}]`,
        desc: mn.finalEdgesDesc,
      };
    }
    return null;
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

  getCaseAlgorithm(c: TutorialCaseDef): string {
    return this.remapAlgorithmForFrontFace(c.algorithm, this.selectedFrontFace());
  }

  getStepTranslation(step: TutorialStepDef): TutorialStepTranslation {
    return this.t().tutorialSteps[step.id];
  }

  getCaseTranslation(step: TutorialStepDef, c: TutorialCaseDef): TutorialCaseTranslation | null {
    return this.t().tutorialSteps[step.id].cases[c.id] ?? null;
  }

  getCasesCountLabel(count: number): string {
    return this.languageService.format(this.t().tutorialCasesCountTemplate, { count });
  }

  getCaseFallbackBadge(index: number): string {
    return this.languageService.format(this.t().tutorialCaseFallbackTemplate, { num: index + 1 });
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

  toggleHint(): void {
    this.showHint.update((v) => !v);
  }

  getMoveDetail(move: string | undefined): MoveGuideDetail {
    const tr = this.t();
    if (!move) {
      return {
        code: 'U',
        arrow: '✓',
        name: tr.tutorialMoveDoneName,
        action: tr.tutorialMoveDoneAction,
      };
    }
    const key = move as TutorialMoveCode;
    const detail = tr.tutorialMoveDetails[key];
    if (detail) {
      return {
        code: key,
        arrow: MOVE_ARROWS[key],
        name: detail.name,
        action: detail.action,
      };
    }
    return {
      code: move as StandardMove,
      arrow: '🔄',
      name: move,
      action: this.languageService.format(tr.tutorialMoveFallbackActionTemplate, { move }),
    };
  }

  isNextExpectedMove(key: string): boolean {
    return this.showHint() && this.nextExpectedMove() === key;
  }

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

  togglePracticeMode(): void {
    this.isPracticeMode.update((v) => !v);
    this.practiceFeedback.set(null);
  }

  setPlaybackSpeed(speed: number): void {
    this.playbackSpeed.set(speed);
  }

  setupPracticeCase(): void {
    this.stopAutoPlay();
    const curCase = this.currentCase();
    const curStep = this.currentStep();
    const tr = this.t();

    const rawSetupSeq =
      curCase?.setupMoves !== undefined
        ? curCase.setupMoves
        : curStep.setupAlgorithm || RubikGroupAlgebra.invertAlgorithm(this.activeAlgorithm());
    const setupSeq = this.remapAlgorithmForFrontFace(rawSetupSeq, this.selectedFrontFace());

    const stepText = this.getStepTranslation(curStep);
    const caseText = curCase ? this.getCaseTranslation(curStep, curCase) : null;
    const label = this.languageService.format(tr.tutorialSetupPrefixTemplate, {
      name: caseText ? caseText.name : stepText.title,
    });

    this.cubeStateService.setupPracticePosition(setupSeq, label);
    this.currentMoveIndex.set(0);
    this.manualCompleted.set(false);
    this.practiceFeedback.set({
      success: true,
      message: tr.tutorialSetupFeedback,
    });
  }

  executeNextMove(): void {
    if (this.isAnimating()) return;
    const moves = this.currentStepMoves();
    const curIdx = this.currentMoveIndex();
    if (curIdx >= moves.length) return;

    this.manualCompleted.set(false);
    this.practiceFeedback.set(null);

    const move = moves[curIdx];
    this.cubeStateService.applyMove(move, () => {
      this.currentMoveIndex.set(curIdx + 1);
    });
  }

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
    const moves = this.currentStepMoves();
    if (this.currentMoveIndex() >= moves.length) {
      this.stopAutoPlay();
      return;
    }

    const move = moves[this.currentMoveIndex()];
    this.cubeStateService.applyMove(move, () => {
      const nextIdx = this.currentMoveIndex() + 1;
      this.currentMoveIndex.set(nextIdx);

      if (nextIdx >= moves.length) {
        this.practiceFeedback.set(null);
        this.stopAutoPlay();
      } else if (this.isAutoPlaying()) {
        const delay = Math.round(550 / this.playbackSpeed());
        this.autoPlayTimer = setTimeout(() => this.runAutoPlayStep(), delay);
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

  onManualMove(move: StandardMove): void {
    if (this.isAnimating()) return;

    const moves = this.currentStepMoves();
    const expectedMove = moves[this.currentMoveIndex()];

    this.cubeStateService.applyMove(move, () => {
      const tr = this.t();
      if (move === expectedMove) {
        const nextIdx = this.currentMoveIndex() + 1;
        this.currentMoveIndex.set(nextIdx);

        if (nextIdx >= moves.length) {
          this.manualCompleted.set(true);
          this.completedSteps.update((set) => new Set(set).add(this.currentStepIndex()));
          this.practiceFeedback.set({
            success: true,
            message: tr.tutorialManualSuccessAll,
          });
        } else {
          this.manualCompleted.set(false);
          this.practiceFeedback.set({
            success: true,
            message: this.languageService.format(tr.tutorialManualCorrectTemplate, {
              move,
              next: moves[nextIdx],
            }),
          });
        }
      } else {
        this.manualCompleted.set(false);
        this.practiceFeedback.set({
          success: false,
          message: this.languageService.format(tr.tutorialManualWrongTemplate, {
            move,
            expected: expectedMove || tr.tutorialOtherMoveFallback,
          }),
        });
      }
    });
  }
}
