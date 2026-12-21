import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  effect,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type RubiksCube3D } from '../../../3d/CubeRenderer';
import { FaceName, PieceType, StandardMove, ViewMode, WorkspacePanel } from '../../../types/cube';
import { FACE_COLORS, FACE_NAMES, RubikGroupAlgebra } from '../../../math/group-algebra';
import { CubeStateService } from '../../../services/cube-state.service';
import { LanguageService } from '../../../services/language.service';
import { Controls3DComponent } from '../controls-3d/controls-3d.component';
import { Cube2DComponent } from '../cube-2d/cube-2d.component';

/**
 * Interactive 3D WebGL / 2D Net cube stage with paint toolbar, algebraic highlight syncing,
 * and 3D turn controls underneath.
 */
@Component({
  selector: 'app-cube-viewport',
  imports: [Controls3DComponent, Cube2DComponent],
  templateUrl: './cube-viewport.component.html',
  styleUrl: './cube-viewport.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubeViewportComponent implements AfterViewInit {
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  readonly cubeStateService = inject(CubeStateService);

  readonly openPanel = output<WorkspacePanel>();

  readonly cubeContainerRef = viewChild<ElementRef<HTMLDivElement>>('cubeContainer');
  readonly cubeRenderer = signal<RubiksCube3D | null>(null);
  private isRendererLoading = false;
  private isDestroyed = false;

  readonly t = this.languageService.t;
  readonly activePage = this.cubeStateService.activePage;
  readonly viewMode = this.cubeStateService.viewMode;
  readonly net2DFaces = this.cubeStateService.net2DFaces;
  readonly customNet = this.cubeStateService.customNet;
  readonly selectedPieceType = this.cubeStateService.selectedPieceType;
  readonly selectedPieceId = this.cubeStateService.selectedPieceId;
  readonly activeSubgroupId = this.cubeStateService.activeSubgroupId;
  readonly activeTab = this.cubeStateService.activeTab;
  readonly orbitPieces = this.cubeStateService.orbitPieces;
  readonly activePieceName = this.cubeStateService.activePieceName;
  readonly explodeFactor = this.cubeStateService.explodeFactor;
  readonly animSpeed = this.cubeStateService.animSpeed;
  readonly showCycleArrows = this.cubeStateService.showCycleArrows;
  readonly cycleFilter = this.cubeStateService.cycleFilter;
  readonly cycleScope = this.cubeStateService.cycleScope;
  readonly analysis = this.cubeStateService.analysis;
  readonly activeCycleAnalysis = this.cubeStateService.activeCycleAnalysis;
  readonly isAnimating = this.cubeStateService.isAnimating;
  readonly is3DPaintMode = this.cubeStateService.is3DPaintMode;
  readonly activeBrushColor = this.cubeStateService.activeBrushColor;
  readonly faceNames = FACE_NAMES;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.isDestroyed = true;
      const renderer = this.cubeRenderer();
      if (renderer) {
        renderer.destroy();
        this.cubeRenderer.set(null);
      }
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

      const page = this.activePage();
      const mode = this.viewMode();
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

      if (!renderer && page !== 'home' && mode === '3d') {
        void this.ensureRendererInitialized();
      } else if (renderer && page !== 'home' && typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(() => renderer.handleResize());
      }
      this.updateHighlights();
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

    this.cubeStateService.tamperRequest$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const renderer = this.cubeRenderer();
      if (renderer) {
        renderer.applyCustomState(this.cubeStateService.cubeState());
      }
      this.updateHighlights();
    });

    this.cubeStateService.resetRequest$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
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

    this.cubeStateService.netSync$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((net) => {
      const renderer = this.cubeRenderer();
      if (renderer) {
        renderer.resetToIdentity();
        renderer.applyNetColors(net);
        this.updateHighlights();
      }
    });
  }

  ngAfterViewInit(): void {
    void this.ensureRendererInitialized();
  }

  private async ensureRendererInitialized(): Promise<void> {
    if (
      this.isDestroyed ||
      this.cubeRenderer() ||
      this.isRendererLoading ||
      this.activePage() === 'home' ||
      this.viewMode() !== '3d'
    ) {
      return;
    }

    const container = this.cubeContainerRef()?.nativeElement;
    if (!container) return;

    this.isRendererLoading = true;
    try {
      const { RubiksCube3D } = await import('../../../3d/CubeRenderer');
      if (this.isDestroyed || this.cubeRenderer()) return;

      this.ngZone.runOutsideAngular(() => {
        try {
          const renderer = new RubiksCube3D(container);
          renderer.animationSpeed = this.animSpeed();
          renderer.enableSwipeToTurn = this.cubeStateService.swipeToTurn();
          renderer.isPaintMode = this.is3DPaintMode();
          renderer.onSwipeMove = (move) => {
            this.ngZone.run(() => {
              if (this.is3DPaintMode()) return;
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
              if (this.activePage() === 'custom' && this.is3DPaintMode()) {
                const brush = this.activeBrushColor();
                const color = this.getFaceColor(brush);
                if (event.materialIndex >= 0) {
                  renderer.paintStickerMesh(event.bodyMesh, event.materialIndex, color);
                }
                this.cubeStateService.paintSticker(event.face, event.row, event.col, color);
              }
            });
          };

          this.ngZone.run(() => {
            if (this.isDestroyed || this.cubeRenderer()) {
              renderer.destroy();
              return;
            }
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
    } finally {
      this.isRendererLoading = false;
    }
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

  getFaceColor(face: FaceName): string {
    return FACE_COLORS[face];
  }

  setBrushColor(face: FaceName): void {
    this.cubeStateService.setActiveBrushColor(face);
  }

  handle2DPaint(event: { face: FaceName; row: number; col: number }): void {
    if (this.activePage() !== 'custom' || !this.is3DPaintMode()) {
      return;
    }
    const brush = this.activeBrushColor();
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
}
