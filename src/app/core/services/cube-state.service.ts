import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { SoundService } from './sound.service';
import { LanguageService } from '../i18n/language.service';
import {
  type AppPage,
  type CubeState,
  type CycleAnalysisScope,
  type CycleFilter,
  type FaceName,
  type MathLabTab,
  type MoveAnalysis,
  type Net2DFaces,
  type StandardMove,
  type SubgroupId,
  type ViewMode,
} from '../models/cube.models';
import {
  FACE_COLORS,
  FACE_NAMES,
  INITIAL_CORNERS,
  INITIAL_EDGES,
  RubikGroupAlgebra,
  type OrbitValidationResult,
  type ReconstructionResult,
} from '../math/group-algebra';
import { type SolveResult } from '../math/cube-solver';
import { SUBGROUP_PRESETS } from '../../features/math-lab/data/math-presets.data';

/**
 * Reactive State Management Service for Rubik's Cube.
 * Single Source of Truth using Angular Signals.
 */
@Injectable({
  providedIn: 'root',
})
export class CubeStateService {
  readonly soundService = inject(SoundService);
  private readonly languageService = inject(LanguageService);

  // ==========================================
  // CORE STATE SIGNALS
  // ==========================================
  readonly cubeState = signal<CubeState>(RubikGroupAlgebra.createIdentityState());
  readonly previousState = signal<CubeState>(RubikGroupAlgebra.createIdentityState());
  readonly lastMove = signal<string>('');
  readonly lastTransitionMove = signal<string | null>(null);
  readonly moveHistory = signal<string[]>([]);
  readonly redoHistory = signal<string[]>([]);
  readonly isAnimating = signal<boolean>(false);

  // ==========================================
  // INTERACTION & NAVIGATION SIGNALS
  // ==========================================
  readonly selectedPieceType = signal<'corner' | 'edge'>('corner');
  readonly selectedPieceId = signal<number>(0);
  readonly activeSubgroupId = signal<SubgroupId>('full');
  readonly activeTab = signal<MathLabTab>('orbit');
  readonly activePage = signal<AppPage>('home');

  // ==========================================
  // VIEW & VISUAL SETTINGS SIGNALS
  // ==========================================
  readonly viewMode = signal<ViewMode>(
    (typeof localStorage !== 'undefined' &&
      (localStorage.getItem('rubik_view_mode') as ViewMode)) ||
      '3d',
  );
  readonly explodeFactor = signal<number>(0);
  readonly animSpeed = signal<number>(
    (() => {
      if (typeof localStorage !== 'undefined') {
        const val = parseFloat(localStorage.getItem('rubik_anim_speed') || '');
        if (!isNaN(val) && val >= 0.05 && val <= 0.5) return val;
      }
      return 0.22;
    })(),
  );
  readonly showCycleArrows = signal<boolean>(
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('rubik_cycle_arrows') !== 'false'
      : true,
  );
  readonly cycleFilter = signal<CycleFilter>('all');
  readonly cycleScope = signal<CycleAnalysisScope>('cumulative');
  readonly swipeToTurn = signal<boolean>(
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('rubik_swipe_to_turn') !== 'false'
      : true,
  );
  readonly shortcutsEnabled = signal<boolean>(
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('rubik_shortcuts_enabled') !== 'false'
      : true,
  );
  readonly is3DPaintMode = signal<boolean>(false);
  readonly activeBrushColor = signal<FaceName>('U');
  readonly customNet = signal<Net2DFaces>(
    RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.createIdentityState()),
  );

  // ==========================================
  // 3D ANIMATION DISPATCH STREAMS
  // ==========================================
  private readonly moveRequestSubject = new Subject<{
    move: StandardMove;
    onComplete?: () => void;
  }>();
  private readonly algorithmRequestSubject = new Subject<{
    moves: StandardMove[];
    onComplete?: () => void;
  }>();
  private readonly tamperRequestSubject = new Subject<
    'twist' | 'flip' | 'swap' | 'repair' | 'coset'
  >();
  private readonly resetRequestSubject = new Subject<void>();
  private readonly scrambleRequestSubject = new Subject<StandardMove[]>();
  private readonly customStateRequestSubject = new Subject<CubeState>();
  private readonly cameraFocusRequestSubject = new Subject<FaceName>();
  private readonly netSyncSubject = new Subject<Net2DFaces>();

  readonly moveRequest$: Observable<{ move: StandardMove; onComplete?: () => void }> =
    this.moveRequestSubject.asObservable();
  readonly algorithmRequest$: Observable<{ moves: StandardMove[]; onComplete?: () => void }> =
    this.algorithmRequestSubject.asObservable();
  readonly tamperRequest$: Observable<'twist' | 'flip' | 'swap' | 'repair' | 'coset'> =
    this.tamperRequestSubject.asObservable();
  readonly resetRequest$: Observable<void> = this.resetRequestSubject.asObservable();
  readonly scrambleRequest$: Observable<StandardMove[]> =
    this.scrambleRequestSubject.asObservable();
  readonly customStateRequest$: Observable<CubeState> =
    this.customStateRequestSubject.asObservable();
  readonly cameraFocusRequest$: Observable<FaceName> =
    this.cameraFocusRequestSubject.asObservable();
  readonly netSync$: Observable<Net2DFaces> = this.netSyncSubject.asObservable();

  // ==========================================
  // DERIVED SIGNALS
  // ==========================================

  readonly lastMoveDisplay = computed<string>(
    () => this.lastMove() || this.languageService.t().stateIdentityLabel,
  );

  readonly isSolved = computed<boolean>(() => RubikGroupAlgebra.isIdentity(this.cubeState()));

  readonly isSolvable = computed<boolean>(() => this.orbitValidation().isValidOrbit);

  readonly customReconstruction = computed<ReconstructionResult>(() =>
    RubikGroupAlgebra.reconstructFrom2DNet(this.customNet()),
  );

  readonly canSolve = computed<boolean>(() => {
    if (this.activePage() === 'custom') {
      const recon = this.customReconstruction();
      return (
        recon.success &&
        !!recon.state &&
        !!recon.orbitValidation?.isValidOrbit &&
        !RubikGroupAlgebra.isIdentity(recon.state)
      );
    }
    return !this.isSolved() && this.isSolvable();
  });

  readonly analysis = computed<MoveAnalysis | null>(() => {
    const last = this.lastTransitionMove();
    if (!last) return null;
    return RubikGroupAlgebra.analyzeTransformation(this.previousState(), this.cubeState(), last);
  });

  readonly cumulativeAnalysis = computed<MoveAnalysis | null>(() => {
    if (this.isSolved()) return null;
    const history = this.moveHistory();
    const label = history.length > 0 ? history.join(' ') : this.lastTransitionMove() || '';
    return RubikGroupAlgebra.analyzeTransformation(
      RubikGroupAlgebra.createIdentityState(),
      this.cubeState(),
      label,
    );
  });

  readonly activeCycleAnalysis = computed<MoveAnalysis | null>(() =>
    this.cycleScope() === 'last' ? this.analysis() : this.cumulativeAnalysis(),
  );

  readonly orbitPieces = computed<{ type: 'corner' | 'edge'; id: number }[]>(() => {
    const pType = this.selectedPieceType();
    const pId = this.selectedPieceId();
    const subgroupId = this.activeSubgroupId();
    const activeSubgroup = SUBGROUP_PRESETS.find((s) => s.id === subgroupId) || SUBGROUP_PRESETS[0];

    const orbit = RubikGroupAlgebra.computeOrbit(pType, pId, activeSubgroup.generators);
    return orbit.orbitPositions.map((pos) => ({ type: pType, id: pos }));
  });

  readonly activePieceName = computed<string>(() =>
    this.selectedPieceType() === 'corner'
      ? INITIAL_CORNERS[this.selectedPieceId()]?.name || 'UFL'
      : INITIAL_EDGES[this.selectedPieceId()]?.name || 'UF',
  );

  readonly net2DFaces = computed<Net2DFaces>(() =>
    RubikGroupAlgebra.compute2DNet(this.cubeState()),
  );

  readonly orbitValidation = computed<OrbitValidationResult>(() =>
    RubikGroupAlgebra.validateSolutionOrbit(this.cubeState()),
  );

  // ==========================================
  // STATE MUTATING ACTIONS
  // ==========================================

  private commitCubeState(next: CubeState, lastMoveLabel?: string | null): void {
    this.previousState.set(this.cubeState());
    this.cubeState.set(next);
    if (lastMoveLabel !== undefined) {
      this.lastMove.set(lastMoveLabel ?? '');
      this.lastTransitionMove.set(lastMoveLabel || null);
    }
    this.customNet.set(RubikGroupAlgebra.compute2DNet(next));
  }

  private syncCubeStateFromCustomNet(label?: string): void {
    const recon = this.customReconstruction();
    if (!recon.success || !recon.state) return;
    const resolvedLabel = label ?? this.languageService.t().stateCustomNetLabel;
    this.previousState.set(this.cubeState());
    this.cubeState.set(RubikGroupAlgebra.cloneState(recon.state));
    this.lastMove.set(resolvedLabel);
    this.lastTransitionMove.set(resolvedLabel);
  }

  applyMove(move: StandardMove, onComplete?: () => void): void {
    const current = this.cubeState();
    const next = RubikGroupAlgebra.applyMove(current, move);

    this.commitCubeState(next);
    this.lastTransitionMove.set(move);

    const history = this.moveHistory();
    const lastEntry = history.length > 0 ? history[history.length - 1] : null;
    const pInfo = lastEntry ? this.getTurnInfo(lastEntry) : null;
    const cInfo = this.getTurnInfo(move);

    if (pInfo && cInfo && pInfo.face === cInfo.face) {
      const totalTurns = (pInfo.turns + cInfo.turns) % 4;
      const remainingHistory = history.slice(0, -1);

      if (totalTurns === 0) {
        this.moveHistory.set(remainingHistory);
        this.lastMove.set(
          remainingHistory.length > 0 ? remainingHistory[remainingHistory.length - 1] : '',
        );
      } else {
        const combinedMove = this.formatMoveFromTurns(pInfo.face, totalTurns);
        this.moveHistory.set([...remainingHistory, combinedMove]);
        this.lastMove.set(combinedMove);
      }
    } else {
      this.moveHistory.update((h) => [...h, move]);
      this.lastMove.set(move);
    }

    this.redoHistory.set([]);

    const isSlice = move === 'M' || move === 'E' || move === 'S';
    this.soundService.playTurnSound(isSlice);

    if (!RubikGroupAlgebra.isIdentity(current) && RubikGroupAlgebra.isIdentity(next)) {
      this.soundService.playSolvedFanfare();
    }

    this.moveRequestSubject.next({ move, onComplete });
  }

  private getTurnInfo(m: string): { face: string; turns: number } | null {
    if (!m) return null;
    const parsed = RubikGroupAlgebra.parseAlgorithm(m);
    if (parsed.length !== 1) return null;
    const single = parsed[0];
    const face = single[0];
    if (single.endsWith('2')) return { face, turns: 2 };
    if (single.endsWith("'")) return { face, turns: 3 };
    return { face, turns: 1 };
  }

  private formatMoveFromTurns(face: string, turns: number): StandardMove {
    const mod = turns % 4;
    if (mod === 2) return `${face}2` as StandardMove;
    if (mod === 3) return `${face}'` as StandardMove;
    return face as StandardMove;
  }

  undoLastMove(): void {
    const history = this.moveHistory();
    if (history.length === 0) return;

    const last = history[history.length - 1];
    const invertedStr = RubikGroupAlgebra.invertAlgorithm(last);
    const invertedMoves = RubikGroupAlgebra.parseAlgorithm(invertedStr);

    if (invertedMoves.length === 1) {
      const invMove = invertedMoves[0];
      const next = RubikGroupAlgebra.applyMove(this.cubeState(), invMove);

      this.commitCubeState(next, invMove);
      this.moveHistory.update((h) => h.slice(0, -1));
      this.redoHistory.update((r) => [last, ...r]);

      const isSlice = invMove === 'M' || invMove === 'E' || invMove === 'S';
      this.soundService.playTurnSound(isSlice);
      this.moveRequestSubject.next({ move: invMove });
    } else if (invertedMoves.length > 1) {
      const next = RubikGroupAlgebra.applyAlgorithm(this.cubeState(), invertedMoves);

      this.commitCubeState(next, invertedStr);
      this.moveHistory.update((h) => h.slice(0, -1));
      this.redoHistory.update((r) => [last, ...r]);

      this.soundService.playTurnSound(false);
      this.algorithmRequestSubject.next({ moves: invertedMoves });
    }
  }

  redoLastMove(): void {
    const redo = this.redoHistory();
    if (redo.length === 0) return;

    const nextEntry = redo[0];
    const remainingRedo = redo.slice(1);
    const parsedMoves = RubikGroupAlgebra.parseAlgorithm(nextEntry);

    if (parsedMoves.length === 1) {
      this.applyMove(parsedMoves[0]);
      this.redoHistory.set(remainingRedo);
    } else if (parsedMoves.length > 1) {
      this.applyAlgorithm(nextEntry);
      this.redoHistory.set(remainingRedo);
    }
  }

  applyAlgorithm(params: { algo: string; onComplete?: () => void } | string): void {
    const algoStr = typeof params === 'string' ? params : params.algo;
    const onComplete = typeof params === 'string' ? undefined : params.onComplete;

    const moves = RubikGroupAlgebra.parseAlgorithm(algoStr);
    if (moves.length === 0) return;

    const next = RubikGroupAlgebra.applyAlgorithm(this.cubeState(), moves);

    this.commitCubeState(next, algoStr);
    this.moveHistory.update((h) => [...h, algoStr]);
    this.redoHistory.set([]);

    this.algorithmRequestSubject.next({ moves, onComplete });
  }

  reset(): void {
    const identity = RubikGroupAlgebra.createIdentityState();

    this.commitCubeState(identity, null);
    this.moveHistory.set([]);
    this.redoHistory.set([]);
    this.resetRequestSubject.next();
  }

  focusCameraFace(face: FaceName): void {
    this.cameraFocusRequestSubject.next(face);
  }

  setCustomCubeState(state: CubeState, label?: string): void {
    const resolvedLabel = label ?? this.languageService.t().statePhysicalInputLabel;
    this.commitCubeState(RubikGroupAlgebra.cloneState(state), resolvedLabel);
    this.moveHistory.update((h) => [...h, resolvedLabel]);
    this.customStateRequestSubject.next(state);
  }

  setupPracticePosition(algoOrMoves: string | readonly StandardMove[], label?: string): void {
    const moves =
      typeof algoOrMoves === 'string'
        ? RubikGroupAlgebra.parseAlgorithm(algoOrMoves)
        : [...algoOrMoves];
    const identity = RubikGroupAlgebra.createIdentityState();
    const nextState = RubikGroupAlgebra.applyAlgorithm(identity, moves);
    const resolvedLabel = label ?? this.languageService.t().statePracticeSetupLabel;

    this.previousState.set(identity);
    this.cubeState.set(nextState);
    this.lastMove.set(resolvedLabel);
    this.lastTransitionMove.set(resolvedLabel);
    this.customNet.set(RubikGroupAlgebra.compute2DNet(nextState));
    this.moveHistory.set(moves);

    this.resetRequestSubject.next();
    this.scrambleRequestSubject.next(moves);
  }

  async solveState(state: CubeState): Promise<SolveResult> {
    const { CubeSolver } = await import('../math/cube-solver');
    return CubeSolver.solve(state);
  }

  loadCustomPhysicalCube(
    _state: CubeState,
    solutionMoves: readonly StandardMove[],
    label?: string,
  ): void {
    const scrambleMoves = RubikGroupAlgebra.invertAlgorithm(solutionMoves);
    this.setupPracticePosition(scrambleMoves, label ?? this.languageService.t().pageCustomCube);
  }

  toggle3DPaintMode(): void {
    this.is3DPaintMode.update((v) => !v);
  }

  set3DPaintMode(enabled: boolean): void {
    this.is3DPaintMode.set(enabled);
  }

  setActiveBrushColor(color: FaceName): void {
    this.activeBrushColor.set(color);
  }

  paintSticker(face: FaceName, row: number, col: number, colorOverride?: string): void {
    const color = colorOverride || FACE_COLORS[this.activeBrushColor()];

    this.customNet.update((net) => {
      const copy = this.cloneNet(net);
      if (copy[face]?.[row]?.[col]) {
        copy[face][row][col].color = color;
      }
      return copy;
    });

    this.syncCubeStateFromCustomNet();
    this.netSyncSubject.next(this.customNet());
  }

  setCustomNet(net: Net2DFaces): void {
    this.customNet.set(net);
    this.syncCubeStateFromCustomNet();
    this.netSyncSubject.next(net);
  }

  setFaceStickers(face: FaceName, colors: string[][]): void {
    this.customNet.update((net) => {
      const copy = this.cloneNet(net);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (r === 1 && c === 1) {
            copy[face][r][c].color = FACE_COLORS[face];
          } else if (colors[r]?.[c]) {
            copy[face][r][c].color = colors[r][c];
          }
        }
      }
      return copy;
    });

    this.syncCubeStateFromCustomNet(this.languageService.t().stateWebcamScanLabel);
    this.netSyncSubject.next(this.customNet());
  }

  resetCustomNetToSolved(): void {
    const solvedNet = RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.createIdentityState());
    this.setCustomNet(solvedNet);
  }

  clearCustomNetToBlank(): void {
    const blankColor = '#334155';
    const copy = this.cloneNet(this.customNet());
    for (const fn of FACE_NAMES) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (r !== 1 || c !== 1) {
            copy[fn][r][c].color = blankColor;
          }
        }
      }
    }
    this.setCustomNet(copy);
  }

  scramble(turnCount = 20): StandardMove[] {
    const faces: StandardMove[] = ['U', 'D', 'L', 'R', 'F', 'B'];
    const modifiers = ['', "'", '2'];
    const scrambleMoves: StandardMove[] = [];

    for (let i = 0; i < turnCount; i++) {
      const face = faces[Math.floor(Math.random() * faces.length)];
      const mod = modifiers[Math.floor(Math.random() * modifiers.length)];
      scrambleMoves.push(`${face}${mod}` as StandardMove);
    }

    let next = this.cubeState();
    for (const m of scrambleMoves) {
      next = RubikGroupAlgebra.applyMove(next, m);
    }

    const label = this.languageService.format(this.languageService.t().stateScrambleLabelTemplate, {
      count: turnCount,
    });
    this.commitCubeState(next, label);
    this.moveHistory.set(scrambleMoves);
    this.scrambleRequestSubject.next(scrambleMoves);

    return scrambleMoves;
  }

  tamperState(action: 'twist' | 'flip' | 'swap' | 'repair'): void {
    const current = this.cubeState();
    let next: CubeState;

    switch (action) {
      case 'twist':
        next = RubikGroupAlgebra.simulateCornerTwist(current, 0, 1);
        break;
      case 'flip':
        next = RubikGroupAlgebra.simulateEdgeFlip(current, 0);
        break;
      case 'swap':
        next = RubikGroupAlgebra.simulatePieceSwap(current);
        break;
      case 'repair':
        next = RubikGroupAlgebra.repairToValidOrbit(current);
        break;
    }

    this.commitCubeState(next, `Simulated ${action}`);
    this.tamperRequestSubject.next(action);
  }

  applyCoset(twistMod3: number, flipMod2: number, parityMismatch: boolean): void {
    const next = RubikGroupAlgebra.createCosetState(
      this.cubeState(),
      twistMod3,
      flipMod2,
      parityMismatch,
    );
    const cosetIndex =
      (((twistMod3 % 3) + 3) % 3) * 4 + (flipMod2 % 2) * 2 + (parityMismatch ? 1 : 0);
    this.commitCubeState(next, `Simulated coset #${cosetIndex}`);
    this.tamperRequestSubject.next('coset');
  }

  // ==========================================
  // SETTINGS & INTERACTION DISPATCHERS
  // ==========================================

  setSelectedPiece(type: 'corner' | 'edge', id: number): void {
    this.selectedPieceType.set(type);
    this.selectedPieceId.set(id);
  }

  setActiveSubgroup(id: SubgroupId): void {
    this.activeSubgroupId.set(id);
  }

  setActiveTab(tab: MathLabTab): void {
    this.activeTab.set(tab);
  }

  setActivePage(page: AppPage): void {
    this.activePage.set(page);
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
    this.writeStorage('rubik_view_mode', mode);
  }

  setExplodeFactor(val: number): void {
    this.explodeFactor.set(val);
  }

  setAnimSpeed(val: number): void {
    this.animSpeed.set(val);
    this.writeStorage('rubik_anim_speed', String(val));
  }

  setShowCycleArrows(show: boolean): void {
    this.showCycleArrows.set(show);
    this.writeStorage('rubik_cycle_arrows', String(show));
  }

  setCycleFilter(filter: CycleFilter): void {
    this.cycleFilter.set(filter);
  }

  setCycleScope(scope: CycleAnalysisScope): void {
    this.cycleScope.set(scope);
  }

  setSwipeToTurn(enable: boolean): void {
    this.swipeToTurn.set(enable);
    this.writeStorage('rubik_swipe_to_turn', String(enable));
  }

  setShortcutsEnabled(enable: boolean): void {
    this.shortcutsEnabled.set(enable);
    this.writeStorage('rubik_shortcuts_enabled', String(enable));
  }

  resetSettingsToDefault(): void {
    this.setAnimSpeed(0.22);
    this.setShowCycleArrows(true);
    this.setCycleFilter('all');
    this.setCycleScope('cumulative');
    this.setSwipeToTurn(true);
    this.setShortcutsEnabled(true);
    this.setExplodeFactor(0);
    this.setViewMode('3d');
  }

  setIsAnimating(animating: boolean): void {
    this.isAnimating.set(animating);
  }

  // ==========================================
  // STATE SERIALIZATION & URL SHARING
  // ==========================================

  get54FaceletString(state: CubeState = this.cubeState()): string {
    return this.get54FaceletStringFromNet(RubikGroupAlgebra.compute2DNet(state));
  }

  get54FaceletStringFromNet(net: Net2DFaces = this.customNet()): string {
    let result = '';
    const colorToFace = (color: string): FaceName => {
      const col = color.toLowerCase();
      for (const fn of FACE_NAMES) {
        if (FACE_COLORS[fn].toLowerCase() === col) return fn;
      }
      return 'U';
    };

    for (const fn of FACE_NAMES) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const stickerColor = net[fn]?.[r]?.[c]?.color || FACE_COLORS[fn];
          result += colorToFace(stickerColor);
        }
      }
    }
    return result;
  }

  isCustomNetDifferentFromSolved(net: Net2DFaces = this.customNet()): boolean {
    for (const fn of FACE_NAMES) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cellColor = net[fn]?.[r]?.[c]?.color?.toLowerCase();
          if (cellColor && cellColor !== FACE_COLORS[fn].toLowerCase()) {
            return true;
          }
        }
      }
    }
    return false;
  }

  parse54FaceletString(str: string): Net2DFaces | null {
    if (!str || str.length !== 54) return null;
    const clean = str.toUpperCase().trim();
    const validLetters = new Set(['U', 'D', 'F', 'B', 'L', 'R']);
    for (const ch of clean) {
      if (!validLetters.has(ch)) return null;
    }

    const net = RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.createIdentityState());
    let idx = 0;
    for (const fn of FACE_NAMES) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const faceLetter = clean[idx++] as FaceName;
          net[fn][r][c].color = FACE_COLORS[faceLetter];
        }
      }
    }
    return net;
  }

  getShareUrl(): string {
    if (typeof window === 'undefined') return '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('moves');
      url.searchParams.delete('state');

      const stateStr = this.isCustomNetDifferentFromSolved()
        ? this.get54FaceletStringFromNet()
        : this.get54FaceletString();
      url.searchParams.set('state', stateStr);

      const history = this.moveHistory();
      if (history.length > 0) {
        const cleanMoves: string[] = [];
        for (const item of history) {
          cleanMoves.push(...RubikGroupAlgebra.parseAlgorithm(item));
        }
        if (cleanMoves.length > 0) {
          url.searchParams.set('moves', cleanMoves.join('_'));
        }
      }
      return url.toString();
    } catch {
      return '';
    }
  }

  loadStateFromUrl(urlStr?: string): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const url = new URL(urlStr || window.location.href, window.location.origin);
      const movesParam = url.searchParams.get('moves');
      const stateParam = url.searchParams.get('state');

      if (movesParam) {
        const moves = RubikGroupAlgebra.parseAlgorithm(movesParam.replace(/_/g, ' '));
        if (moves.length > 0) {
          this.setupPracticePosition(moves, this.languageService.t().stateSharedScrambleLabel);
          this.setCustomNet(RubikGroupAlgebra.compute2DNet(this.cubeState()));
          return true;
        }
      }

      if (stateParam && stateParam.length === 54) {
        const net = this.parse54FaceletString(stateParam);
        if (net) {
          this.setCustomNet(net);
          const recon = RubikGroupAlgebra.reconstructFrom2DNet(net);
          const sharedLabel = this.languageService.t().stateSharedCubeLabel;
          if (recon.success && recon.state) {
            this.setCustomCubeState(recon.state, sharedLabel);
            this.netSyncSubject.next(net);
            if (recon.orbitValidation?.isValidOrbit) {
              const loadedState = this.cubeState();
              const targetState = recon.state;
              void this.solveState(targetState).then((sol) => {
                if (sol.isValid && sol.allMoves.length > 0 && this.cubeState() === loadedState) {
                  this.loadCustomPhysicalCube(targetState, sol.allMoves, sharedLabel);
                }
              });
            }
            return true;
          }
          this.netSyncSubject.next(net);
          return true;
        }
      }
    } catch {
      return false;
    }
    return false;
  }

  private cloneNet(net: Net2DFaces): Net2DFaces {
    return {
      U: net.U.map((r) => r.map((c) => ({ ...c }))),
      D: net.D.map((r) => r.map((c) => ({ ...c }))),
      F: net.F.map((r) => r.map((c) => ({ ...c }))),
      B: net.B.map((r) => r.map((c) => ({ ...c }))),
      L: net.L.map((r) => r.map((c) => ({ ...c }))),
      R: net.R.map((r) => r.map((c) => ({ ...c }))),
    };
  }

  private writeStorage(key: string, value: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
}
