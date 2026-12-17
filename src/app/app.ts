import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { RubiksCube3D } from './3d/CubeRenderer';
import { FaceName, PieceType, StandardMove, ViewMode } from './types/cube';
import { FACE_COLORS, FACE_NAMES, RubikGroupAlgebra } from './math/group-algebra';
import { LanguageService } from './services/language.service';
import { CubeStateService } from './services/cube-state.service';
import { SoundService } from './services/sound.service';
import { ToastService } from './services/toast.service';
import { Controls3DComponent } from './components/cube/controls-3d/controls-3d.component';
import { Cube2DComponent } from './components/cube/cube-2d/cube-2d.component';
import { SolveModalComponent } from './components/shared/solve-modal/solve-modal.component';
import { ShareModalComponent } from './components/shared/share-modal/share-modal.component';
import { ShortcutsModalComponent } from './components/shared/shortcuts-modal/shortcuts-modal.component';
import { SettingsModalComponent } from './components/shared/settings-modal/settings-modal.component';
import { CubeMovesGuideComponent } from './components/shared/cube-moves-guide/cube-moves-guide.component';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Controls3DComponent,
    Cube2DComponent,
    SolveModalComponent,
    ShareModalComponent,
    ShortcutsModalComponent,
    SettingsModalComponent,
    CubeMovesGuideComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleGlobalKeyDown($event)',
  },
})
export class App implements AfterViewInit {
  private readonly ngZone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  readonly cubeStateService = inject(CubeStateService);
  readonly soundService = inject(SoundService);
  readonly toastService = inject(ToastService);

  readonly t = this.languageService.t;
  readonly language = this.languageService.language;
  readonly toastMessage = this.toastService.message;

  readonly cubeContainerRef = viewChild<ElementRef<HTMLDivElement>>('cubeContainer');
  readonly cubeRenderer = signal<RubiksCube3D | null>(null);

  // Delegated Reactive State Signals
  readonly cubeState = this.cubeStateService.cubeState;
  readonly previousState = this.cubeStateService.previousState;
  readonly lastMove = this.cubeStateService.lastMove;
  readonly selectedPieceType = this.cubeStateService.selectedPieceType;
  readonly selectedPieceId = this.cubeStateService.selectedPieceId;
  readonly activeSubgroupId = this.cubeStateService.activeSubgroupId;
  readonly activeTab = this.cubeStateService.activeTab;
  readonly activePage = this.cubeStateService.activePage;
  readonly viewMode = this.cubeStateService.viewMode;
  readonly net2DFaces = this.cubeStateService.net2DFaces;
  readonly customNet = this.cubeStateService.customNet;
  readonly explodeFactor = this.cubeStateService.explodeFactor;
  readonly animSpeed = this.cubeStateService.animSpeed;
  readonly showCycleArrows = this.cubeStateService.showCycleArrows;
  readonly cycleFilter = this.cubeStateService.cycleFilter;
  readonly cycleScope = this.cubeStateService.cycleScope;
  readonly isAnimating = this.cubeStateService.isAnimating;
  readonly is3DPaintMode = this.cubeStateService.is3DPaintMode;
  readonly activeBrushColor = this.cubeStateService.activeBrushColor;
  readonly faceNames = FACE_NAMES;
  readonly faceColors = FACE_COLORS;

  // Delegated Computed Signals
  readonly orbitPieces = this.cubeStateService.orbitPieces;
  readonly analysis = this.cubeStateService.analysis;
  readonly activeCycleAnalysis = this.cubeStateService.activeCycleAnalysis;
  readonly isSolved = this.cubeStateService.isSolved;
  readonly isSolvable = this.cubeStateService.isSolvable;
  readonly activePieceName = this.cubeStateService.activePieceName;

  // Active Panel Signal ('solve' | 'share' | 'settings' | 'shortcuts' | 'guide' | null)
  readonly activePanel = signal<'solve' | 'share' | 'settings' | 'shortcuts' | 'guide' | null>(null);

  // Computed signals for backward compatibility
  readonly isSolveModalOpen = computed<boolean>(() => this.activePanel() === 'solve');
  readonly isShortcutsModalOpen = computed<boolean>(() => this.activePanel() === 'shortcuts');
  readonly isShareModalOpen = computed<boolean>(() => this.activePanel() === 'share');
  readonly isSettingsModalOpen = computed<boolean>(() => this.activePanel() === 'settings');

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((e) => {
        const url = e.urlAfterRedirects;
        if (url.includes('validator')) {
          this.cubeStateService.setActivePage('validator');
        } else if (url.includes('tutorial')) {
          this.cubeStateService.setActivePage('tutorial');
        } else if (url.includes('math')) {
          this.cubeStateService.setActivePage('math');
        } else if (url.includes('custom')) {
          this.cubeStateService.setActivePage('custom');
        } else {
          this.cubeStateService.setActivePage('home');
        }
        if (!url.includes('custom') && this.cubeStateService.is3DPaintMode()) {
          this.cubeStateService.set3DPaintMode(false);
        }
        this.activePanel.set(null);
        if (
          typeof window !== 'undefined' &&
          (url.includes('c=') || url.includes('moves=') || url.includes('state='))
        ) {
          const loaded = this.cubeStateService.loadStateFromUrl(url);
          if (loaded) {
            this.toastService.show(this.t().shareLoadedNotification);
          }
        }
        this.updateHighlights();
      });

    effect(() => {
      const renderer = this.cubeRenderer();
      const speed = this.animSpeed();
      const swipe = this.cubeStateService.swipeToTurn();
      const paint = this.is3DPaintMode();
      if (renderer) {
        renderer.animationSpeed = speed;
        renderer.enableSwipeToTurn = swipe;
        renderer.isPaintMode = paint;
      }
      this.activePage();
      const page = this.activePage();
      this.selectedPieceType();
      this.selectedPieceId();
      this.activeSubgroupId();
      this.activeTab();
      this.showCycleArrows();
      this.cycleFilter();
      this.cycleScope();
      this.analysis();
      this.activeCycleAnalysis();
      this.explodeFactor();

      if (renderer && page !== 'home' && typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(() => renderer.handleResize());
      }
      this.updateHighlights();
    });

    if (typeof window !== 'undefined') {
      const loaded = this.cubeStateService.loadStateFromUrl();
      if (loaded) {
        setTimeout(() => {
          this.toastService.show(this.t().shareLoadedNotification);
        }, 500);
      }
    }

    this.destroyRef.onDestroy(() => {
      const renderer = this.cubeRenderer();
      if (renderer) {
        renderer.destroy();
        this.cubeRenderer.set(null);
      }
    });
  }

  ngAfterViewInit(): void {
    const container = this.cubeContainerRef()?.nativeElement;
    if (!container) return;

    this.ngZone.runOutsideAngular(() => {
      try {
        const renderer = new RubiksCube3D(container);
        renderer.animationSpeed = this.cubeStateService.animSpeed();
        renderer.enableSwipeToTurn = this.cubeStateService.swipeToTurn();
        renderer.isPaintMode = this.cubeStateService.is3DPaintMode();
        renderer.onSwipeMove = (move) => {
          this.ngZone.run(() => {
            if (this.cubeStateService.is3DPaintMode()) return;
            this.handleApplyMove(move);
          });
        };
        renderer.onPieceClick = (pieceType, pieceId) => {
          this.ngZone.run(() => {
            if (this.activePage() !== 'math') return;
            this.cubeStateService.setSelectedPiece(pieceType, pieceId);
            this.updateHighlights();
          });
        };

        renderer.onStickerClick = (event) => {
          this.ngZone.run(() => {
            if (this.activePage() === 'custom' && this.cubeStateService.is3DPaintMode()) {
              const brush = this.cubeStateService.activeBrushColor();
              const color = this.getFaceColor(brush);
              if (event.materialIndex >= 0) {
                renderer.paintStickerMesh(event.bodyMesh, event.materialIndex, color);
              }
              this.cubeStateService.paintSticker(event.face, event.row, event.col, color);
            }
          });
        };

        this.ngZone.run(() => {
          this.cubeRenderer.set(renderer);
          const current = this.cubeStateService.cubeState();
          if (!RubikGroupAlgebra.isIdentity(current)) {
            const history = this.cubeStateService.moveHistory();
            const cleanMoves: StandardMove[] = [];
            let allHistoryIsMoves = history.length > 0;
            for (const item of history) {
              const parsed = RubikGroupAlgebra.parseAlgorithm(item);
              if (parsed.length === 0) {
                allHistoryIsMoves = false;
                break;
              }
              cleanMoves.push(...parsed);
            }
            if (allHistoryIsMoves && cleanMoves.length > 0) {
              for (const m of cleanMoves) {
                renderer.applyMoveInstant(m);
              }
            } else {
              renderer.applyCustomState(current);
            }
          }
          this.updateHighlights();
        });
      } catch (err) {
        console.warn('WebGL context unavailable or not supported:', err);
      }
    });

    this.cubeStateService.moveRequest$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ move, onComplete }) => {
        this.animateSingleMove(move, onComplete);
      });

    this.cubeStateService.algorithmRequest$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ moves, onComplete }) => {
        this.animateAlgorithmMoves(moves, onComplete);
      });

    this.cubeStateService.tamperRequest$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const renderer = this.cubeRenderer();
        if (renderer) {
          // Always recolor 3D exterior stickers from the algebraic CubeState net
          // so physical swaps, twists, flips, and cosets never expose dark inner plastic.
          renderer.applyCustomState(this.cubeState());
        }
        this.updateHighlights();
      });

    this.cubeStateService.resetRequest$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const renderer = this.cubeRenderer();
        if (renderer) {
          renderer.resetToIdentity();
          this.updateHighlights();
        }
      });

    this.cubeStateService.scrambleRequest$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((moves) => {
        const renderer = this.cubeRenderer();
        if (renderer) {
          for (const m of moves) {
            renderer.applyMoveInstant(m);
          }
          this.updateHighlights();
        }
      });

    this.cubeStateService.customStateRequest$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => {
        const renderer = this.cubeRenderer();
        if (renderer) {
          renderer.applyCustomState(state);
          this.updateHighlights();
        }
      });

    this.cubeStateService.cameraFocusRequest$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((face) => {
        this.cubeRenderer()?.focusFace(face);
      });

    this.cubeStateService.netSync$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((net) => {
        const renderer = this.cubeRenderer();
        if (renderer) {
          renderer.resetToIdentity();
          renderer.applyNetColors(net);
          this.updateHighlights();
        }
      });
  }

  toggleViewMode(): void {
    const next = this.viewMode() === '3d' ? '2d' : '3d';
    this.setViewMode(next);
  }

  setViewMode(mode: ViewMode): void {
    this.cubeStateService.setViewMode(mode);
  }

  handlePieceClick(type: PieceType, id: number): void {
    if (this.activePage() !== 'math') return;
    if (type === 'corner' || type === 'edge') {
      this.cubeStateService.setSelectedPiece(type, id);
      this.updateHighlights();
    }
  }

  updateHighlights(): void {
    const renderer = this.cubeRenderer();
    if (!renderer) return;

    if (this.activePage() !== 'math') {
      renderer.setHighlight({
        selectedPieceType: undefined,
        selectedPieceId: undefined,
        orbitPieces: [],
        showCycleArrows: false,
        cycleData: [],
        explodedOffset: this.explodeFactor(),
      });
      return;
    }

    const pType = this.selectedPieceType();
    const pId = this.selectedPieceId();
    const tab = this.activeTab();
    const showArrows = this.showCycleArrows();
    const anal = this.activeCycleAnalysis();
    const explode = this.explodeFactor();
    const orbitPieces = this.orbitPieces();

    const filter = this.cycleFilter();
    const cycleData = !anal
      ? []
      : filter === 'corners'
        ? anal.cornerCycles
        : filter === 'edges'
          ? anal.edgeCycles
          : [...anal.cornerCycles, ...anal.edgeCycles];

    renderer.setHighlight({
      selectedPieceType: pType,
      selectedPieceId: pId,
      orbitPieces: tab === 'orbit' ? orbitPieces : undefined,
      showCycleArrows: showArrows && tab === 'cycles',
      cycleData,
      explodedOffset: explode,
    });
  }

  private animateSingleMove(move: StandardMove, onComplete?: () => void): void {
    const renderer = this.cubeRenderer();
    if (!renderer) {
      onComplete?.();
      return;
    }

    this.cubeStateService.setIsAnimating(true);
    this.ngZone.runOutsideAngular(() => {
      renderer.animateMove(move, () => {
        this.ngZone.run(() => {
          if (!renderer.isAnimating) {
            this.cubeStateService.setIsAnimating(false);
          }
          this.updateHighlights();
          onComplete?.();
        });
      });
    });
  }

  private animateAlgorithmMoves(moves: StandardMove[], onComplete?: () => void): void {
    const renderer = this.cubeRenderer();
    if (!renderer) {
      onComplete?.();
      return;
    }

    this.cubeStateService.setIsAnimating(true);
    let completedCount = 0;
    this.ngZone.runOutsideAngular(() => {
      moves.forEach((m) => {
        renderer.animateMove(m, () => {
          completedCount++;
          if (completedCount === moves.length) {
            this.ngZone.run(() => {
              this.cubeStateService.setIsAnimating(false);
              this.updateHighlights();
              onComplete?.();
            });
          }
        });
      });
    });
  }

  handleApplyMove(move: StandardMove): void {
    this.cubeStateService.applyMove(move);
  }

  handleReset(): void {
    this.cubeStateService.reset();
  }

  handleScramble(): void {
    this.cubeStateService.scramble(20);
  }

  handleExplodeChange(val: number): void {
    this.cubeStateService.setExplodeFactor(val);
    const renderer = this.cubeRenderer();
    if (renderer) {
      renderer.setExplode(val);
      this.updateHighlights();
    }
  }

  handleSpeedChange(val: number): void {
    this.cubeStateService.setAnimSpeed(val);
    const renderer = this.cubeRenderer();
    if (renderer) {
      renderer.animationSpeed = val;
    }
  }

  handleResetCamera(): void {
    this.cubeRenderer()?.resetCamera();
  }

  setShowCycleArrows(show: boolean): void {
    this.cubeStateService.setShowCycleArrows(show);
    this.updateHighlights();
  }

  toggleLanguage(): void {
    this.languageService.toggleLanguage();
  }

  getFaceColor(face: FaceName): string {
    return FACE_COLORS[face];
  }

  setBrushColor(face: FaceName): void {
    this.cubeStateService.setActiveBrushColor(face);
  }

  handle2DPaint(event: { face: FaceName; row: number; col: number }): void {
    if (this.activePage() !== 'custom' || !this.cubeStateService.is3DPaintMode()) {
      return;
    }
    const brush = this.cubeStateService.activeBrushColor();
    this.cubeStateService.paintSticker(event.face, event.row, event.col, this.getFaceColor(brush));
  }

  resetCustomNetToSolved(): void {
    this.cubeStateService.resetCustomNetToSolved();
  }

  clearCustomNetToBlank(): void {
    this.cubeStateService.clearCustomNetToBlank();
  }

  toggle3DPaintMode(): void {
    if (this.activePage() !== 'custom') {
      return;
    }
    this.cubeStateService.toggle3DPaintMode();
  }

  exit3DPaintMode(): void {
    this.cubeStateService.set3DPaintMode(false);
  }

  openSolveModal(): void {
    this.activePanel.update((p) => (p === 'solve' ? null : 'solve'));
  }

  closeSolveModal(): void {
    if (this.activePanel() === 'solve') this.activePanel.set(null);
  }

  toggleSound(): void {
    this.soundService.toggleMute();
  }

  openShortcutsModal(): void {
    this.activePanel.update((p) => (p === 'shortcuts' ? null : 'shortcuts'));
  }

  closeShortcutsModal(): void {
    if (this.activePanel() === 'shortcuts') this.activePanel.set(null);
  }

  toggleShortcutsModal(): void {
    this.activePanel.update((p) => (p === 'shortcuts' ? null : 'shortcuts'));
  }

  openShareModal(): void {
    this.activePanel.update((p) => (p === 'share' ? null : 'share'));
  }

  closeShareModal(): void {
    if (this.activePanel() === 'share') this.activePanel.set(null);
  }

  openSettingsModal(): void {
    this.activePanel.update((p) => (p === 'settings' ? null : 'settings'));
  }

  closeSettingsModal(): void {
    if (this.activePanel() === 'settings') this.activePanel.set(null);
  }

  toggleSettingsModal(): void {
    this.activePanel.update((p) => (p === 'settings' ? null : 'settings'));
  }

  closeActivePanel(): void {
    this.activePanel.set(null);
  }

  openGuidePanel(): void {
    if (this.activePage() === 'home') {
      this.activePanel.set(null);
      return;
    }
    this.activePanel.update((p) => (p === 'guide' ? null : 'guide'));
  }

  openShortcutsFromSettings(): void {
    this.activePanel.set('shortcuts');
  }

  handleTestMove(): void {
    // Quickly rotate U then U' so user immediately sees/hears the animation speed and sound
    if (this.isAnimating()) return;
    this.handleApplyMove('U');
    setTimeout(() => {
      this.handleApplyMove("U'");
    }, 450);
  }

  handleGlobalKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (event.key === 'Escape') {
      if (this.activePanel()) {
        this.closeActivePanel();
        return;
      }
    }

    if (event.key === '?' || (event.shiftKey && event.key === '/')) {
      event.preventDefault();
      this.toggleShortcutsModal();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && (event.key === 'z' || event.key === 'Z')) {
      event.preventDefault();
      this.cubeStateService.undoLastMove();
      return;
    }

    if (!event.ctrlKey && !event.altKey && !event.metaKey) {
      if (event.key.toLowerCase() === 'z') {
        event.preventDefault();
        this.cubeStateService.undoLastMove();
        return;
      }

      const keyUpper = event.key.toUpperCase();
      const validFaces = ['R', 'L', 'U', 'D', 'F', 'B', 'M', 'E', 'S'];
      if (validFaces.includes(keyUpper)) {
        event.preventDefault();
        if (this.isAnimating()) return;
        const move = event.shiftKey ? `${keyUpper}'` : keyUpper;
        this.cubeStateService.applyMove(move as StandardMove);
      }
    }
  }
}
