import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CubeStateService } from './cube-state.service';
import { FACE_COLORS, RubikGroupAlgebra } from '../math/group-algebra';

describe('CubeStateService (Reactive Signals & Separation of Concerns)', () => {
  let service: CubeStateService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [CubeStateService],
    });
    service = TestBed.inject(CubeStateService);
  });

  it('initializes with identity state e and isSolved = true', () => {
    expect(service.isSolved()).toBe(true);
    expect(service.lastMoveDisplay()).toBe('e (Identity)');
    expect(RubikGroupAlgebra.isIdentity(service.cubeState())).toBe(true);
  });

  it('reactively updates cubeState, previousState, and isSolved on applyMove', () => {
    service.applyMove('R');

    expect(service.isSolved()).toBe(false);
    expect(service.lastMove()).toBe('R');
    expect(service.lastMoveDisplay()).toBe('R');
    expect(RubikGroupAlgebra.isIdentity(service.previousState())).toBe(true);
    expect(RubikGroupAlgebra.isIdentity(service.cubeState())).toBe(false);
    expect(service.moveHistory()).toEqual(['R']);

    const analysis = service.analysis();
    expect(analysis).not.toBeNull();
    expect(analysis?.move).toBe('R');
    expect(analysis?.order).toBe(4);
  });

  it('returns to solved state when applying inverse move', () => {
    service.applyMove('U');
    expect(service.isSolved()).toBe(false);

    service.applyMove("U'");
    expect(service.isSolved()).toBe(true);
    expect(service.moveHistory()).toEqual([]);
  });

  it('executes algorithms, resets, and scrambles cleanly', () => {
    service.applyAlgorithm("R U R' U'");
    expect(service.isSolved()).toBe(false);
    expect(service.lastMove()).toBe("R U R' U'");

    service.reset();
    expect(service.isSolved()).toBe(true);
    expect(service.lastMoveDisplay()).toBe('e (Identity)');
    expect(service.moveHistory()).toEqual([]);

    const scrambleMoves = service.scramble(15);
    expect(scrambleMoves.length).toBe(15);
    expect(service.lastMove()).toContain('15');
    expect(service.moveHistory().length).toBe(15);
    expect(service.isSolved()).toBe(false);
  });

  it('reactively updates 2D net and orbit pieces based on active subgroup and selected piece', () => {
    const initialNet = service.net2DFaces();
    service.applyMove('F');
    expect(service.net2DFaces().U[2][1].color).not.toBe(initialNet.U[2][1].color);

    service.setSelectedPiece('corner', 0);
    service.setActiveSubgroup('full');
    expect(service.orbitPieces().length).toBe(8);
    expect(service.activePieceName()).toBe('UFL');

    service.setActiveSubgroup('klein4');
    expect(service.orbitPieces().length).toBeLessThan(8);

    service.setSelectedPiece('edge', 0);
    expect(service.activePieceName()).toBe('UF');
  });

  it('handles tampering (twist, flip, swap, repair) and coset selection reactively', () => {
    expect(service.orbitValidation().isValidOrbit).toBe(true);

    service.tamperState('twist');
    expect(service.orbitValidation().isCornerTwistValid).toBe(false);

    service.tamperState('flip');
    expect(service.orbitValidation().isEdgeFlipValid).toBe(false);

    service.tamperState('swap');
    expect(service.orbitValidation().isParityValid).toBe(false);

    service.tamperState('repair');
    expect(service.orbitValidation().isValidOrbit).toBe(true);

    service.applyCoset(2, 1, true);
    expect(service.orbitValidation().cosetIndex).toBe(11);
  });

  it('emits RxJS animation, camera focus, and net sync streams', () => {
    let emittedMove = '';
    let focusedFace = '';
    let syncCalled = false;

    const sub1 = service.moveRequest$.subscribe((req) => (emittedMove = req.move));
    const sub2 = service.cameraFocusRequest$.subscribe((f) => (focusedFace = f));
    const sub3 = service.netSync$.subscribe(() => (syncCalled = true));

    service.applyMove('L');
    service.focusCameraFace('R');
    service.setActiveBrushColor('R');
    service.paintSticker('F', 0, 0);

    expect(emittedMove).toBe('L');
    expect(focusedFace).toBe('R');
    expect(syncCalled).toBe(true);
    expect(service.customNet().F[0][0].color).toBe('#ef4444');

    // Centers can also be painted
    service.setActiveBrushColor('U');
    service.paintSticker('F', 1, 1);
    expect(service.customNet().F[1][1].color).toBe('#eab308');

    // Clear to blank preserves centers and clears non-centers
    service.clearCustomNetToBlank();
    expect(service.customNet().U[1][1].color).toBe(FACE_COLORS.U);
    expect(service.customNet().U[0][0].color).toBe('#334155');

    sub1.unsubscribe();
    sub2.unsubscribe();
    sub3.unsubscribe();
  });

  it('serializes/deserializes 54-facelet strings and direct share URLs (?state & ?moves)', () => {
    const solvedStr = service.get54FaceletString();
    expect(solvedStr.length).toBe(54);
    expect(solvedStr.startsWith('UUUUUUUUU')).toBe(true);

    const parsed = service.parse54FaceletString(solvedStr);
    expect(parsed?.U[0][0].color).toBe(FACE_COLORS.U);
    expect(service.parse54FaceletString('INVALID')).toBeNull();

    service.applyMove('R');
    service.applyMove('U');
    const shareUrl = service.getShareUrl();
    expect(shareUrl).toContain('state=');
    expect(shareUrl).toContain('moves=R_U');

    service.reset();
    expect(service.loadStateFromUrl(shareUrl)).toBe(true);
    expect(service.moveHistory()).toEqual(['R', 'U']);

    service.reset();
    expect(service.loadStateFromUrl("http://localhost/?moves=R_U_R'_U'")).toBe(true);
    expect(service.moveHistory()).toEqual(['R', 'U', "R'", "U'"]);

    // State-only custom URL
    service.reset();
    service.setActivePage('custom');
    service.setActiveBrushColor('F');
    service.paintSticker('U', 0, 0);
    const customUrl = service.getShareUrl();
    service.reset();
    service.resetCustomNetToSolved();
    expect(service.loadStateFromUrl(customUrl)).toBe(true);
    expect(service.customNet().U[0][0].color).toBe(FACE_COLORS.F);
  });

  it('supports undo, redo, inverse cancellation, and mod-4 consecutive move merging', () => {
    service.applyMove('R');
    service.applyMove('U');
    service.undoLastMove();
    expect(service.moveHistory()).toEqual(['R']);
    expect(service.redoHistory()).toEqual(['U']);

    service.redoLastMove();
    expect(service.moveHistory()).toEqual(['R', 'U']);

    service.applyMove("U'");
    service.applyMove("R'");
    expect(service.isSolved()).toBe(true);
    expect(service.moveHistory()).toEqual([]);

    // Mod-4 merging: R + R -> R2, + R -> R', + R2 -> R
    service.applyMove('R');
    service.applyMove('R');
    expect(service.moveHistory()).toEqual(['R2']);
    service.applyMove('R');
    expect(service.moveHistory()).toEqual(["R'"]);
    service.applyMove('R2');
    expect(service.moveHistory()).toEqual(['R']);
  });

  it('tracks cumulative vs last-move cycle analysis accurately', () => {
    expect(service.cycleScope()).toBe('cumulative');
    service.applyMove('R');
    service.applyMove('U');

    const fullAnal = service.activeCycleAnalysis();
    expect(fullAnal?.move).toBe('R U');
    expect(fullAnal?.order).toBe(105);

    service.setCycleScope('last');
    const lastAnal = service.activeCycleAnalysis();
    expect(lastAnal?.move).toBe('U');
    expect(lastAnal?.order).toBe(4);
  });

  it('persists and resets preferences including shortcutsEnabled', () => {
    service.setAnimSpeed(0.1);
    service.setExplodeFactor(0.5);
    service.setShowCycleArrows(false);
    service.setSwipeToTurn(false);
    service.setShortcutsEnabled(false);

    expect(localStorage.getItem('rubik_shortcuts_enabled')).toBe('false');

    service.resetSettingsToDefault();
    expect(service.animSpeed()).toBe(0.22);
    expect(service.explodeFactor()).toBe(0);
    expect(service.showCycleArrows()).toBe(true);
    expect(service.swipeToTurn()).toBe(true);
    expect(service.shortcutsEnabled()).toBe(true);
  });

  it('keeps canSolve synced with solvability and custom net reconstruction validity', () => {
    expect(service.canSolve()).toBe(false);
    service.applyAlgorithm("R U R' U'");
    expect(service.canSolve()).toBe(true);

    service.tamperState('twist');
    expect(service.canSolve()).toBe(false);

    service.reset();
    service.applyAlgorithm("R U R' U'");
    service.setActivePage('custom');
    expect(service.canSolve()).toBe(true);

    service.paintSticker('F', 0, 2, FACE_COLORS.R);
    expect(service.canSolve()).toBe(false);
  });
});
