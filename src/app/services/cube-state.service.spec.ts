import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { CubeStateService } from './cube-state.service';
import { RubikGroupAlgebra, FACE_COLORS } from '../math/group-algebra';

describe('CubeStateService (Reactive Signals & Separation of Concerns)', () => {
  let service: CubeStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CubeStateService],
    });
    service = TestBed.inject(CubeStateService);
  });

  it('initializes with identity state e and isSolved = true', () => {
    expect(service.isSolved()).toBe(true);
    expect(service.lastMove()).toBe('e (Identity)');
    expect(RubikGroupAlgebra.isIdentity(service.cubeState())).toBe(true);
  });

  it('reactively updates cubeState, previousState, and isSolved on applyMove', () => {
    expect(service.isSolved()).toBe(true);

    service.applyMove('R');

    expect(service.isSolved()).toBe(false);
    expect(service.lastMove()).toBe('R');
    expect(RubikGroupAlgebra.isIdentity(service.previousState())).toBe(true);
    expect(RubikGroupAlgebra.isIdentity(service.cubeState())).toBe(false);
    expect(service.moveHistory()).toEqual(['R']);

    // Computed analysis signal should reactively reflect the R move
    const analysis = service.analysis();
    expect(analysis).not.toBeNull();
    expect(analysis?.move).toBe('R');
    expect(analysis?.order).toBe(4); // ord(R) = 4
  });

  it('returns to solved state when applying inverse move', () => {
    service.applyMove('U');
    expect(service.isSolved()).toBe(false);

    service.applyMove("U'");
    expect(service.isSolved()).toBe(true);
    expect(service.moveHistory()).toEqual([]);
  });

  it('executes algorithms and updates state', () => {
    service.applyAlgorithm("R U R' U'");
    expect(service.isSolved()).toBe(false);
    expect(service.lastMove()).toBe("R U R' U'");

    // Cauchy analysis computed signal should react
    const cauchy = service.cauchyAnalysis();
    expect(cauchy).not.toBeNull();
    expect(cauchy?.order).toBe(6);
    expect(cauchy?.primeDivisors).toEqual([2, 3]);
  });

  it('resets state to identity e cleanly', () => {
    service.applyMove('F');
    service.applyMove('B');
    expect(service.isSolved()).toBe(false);

    service.reset();
    expect(service.isSolved()).toBe(true);
    expect(service.lastMove()).toBe('e (Identity)');
    expect(service.moveHistory()).toEqual([]);
  });

  it('scrambles the cube with specified turn count', () => {
    const scrambleMoves = service.scramble(15);
    expect(scrambleMoves.length).toBe(15);
    expect(service.lastMove()).toContain('Scramble (15 turns)');
    expect(service.moveHistory().length).toBe(15);
    expect(service.isSolved()).toBe(false);
  });

  it('reactively updates 2D net unfolded layout when cube moves', () => {
    const initialNet = service.net2DFaces();
    expect(initialNet.U[1][1].face).toBe('U');

    service.applyMove('F');
    const updatedNet = service.net2DFaces();
    expect(updatedNet).toBeDefined();
    // After F turn, U layer facelets adjacent to F (row 2) change color
    expect(updatedNet.U[2][1].color).not.toBe(initialNet.U[2][1].color);
  });

  it('reactively computes orbit pieces based on active subgroup and selected piece', () => {
    service.setSelectedPiece('corner', 0);
    service.setActiveSubgroup('full');
    expect(service.orbitPieces().length).toBe(8);

    // Klein 4 subgroup <R2, U2> has a smaller orbit
    service.setActiveSubgroup('klein4');
    expect(service.orbitPieces().length).toBeLessThan(8);
  });

  it('handles state tampering and updates orbitValidation reactively', () => {
    expect(service.orbitValidation().isValidOrbit).toBe(true);

    service.tamperState('twist');
    expect(service.orbitValidation().isValidOrbit).toBe(false);
    expect(service.orbitValidation().isCornerTwistValid).toBe(false);

    service.tamperState('repair');
    expect(service.orbitValidation().isValidOrbit).toBe(true);
  });

  it('emits animation request via RxJS stream when applyMove is called', () => {
    let emittedMove = '';
    const sub = service.moveRequest$.subscribe((req) => {
      emittedMove = req.move;
    });

    service.applyMove('L');
    expect(emittedMove).toBe('L');
    sub.unsubscribe();
  });

  it('allows painting stickers directly on customNet and broadcasts netSync', () => {
    let syncCalled = false;
    const sub = service.netSync$.subscribe((net) => {
      syncCalled = true;
      expect(net.F[0][0].color).toBe('#ef4444');
    });

    service.setActiveBrushColor('R'); // Red: #ef4444
    service.paintSticker('F', 0, 0);

    expect(service.customNet().F[0][0].color).toBe('#ef4444');
    expect(syncCalled).toBe(true);
    sub.unsubscribe();
  });

  it('allows painting centers without locking them', () => {
    service.setActiveBrushColor('U'); // Yellow: #eab308
    service.paintSticker('F', 1, 1);

    expect(service.customNet().F[1][1].color).toBe('#eab308');
  });

  it('correctly serializes and deserializes 54-facelet state representation', () => {
    const solvedStr = service.get54FaceletString();
    expect(solvedStr.length).toBe(54);
    // Solved state has 9 of each face letter: U, D, F, B, L, R
    expect(solvedStr.startsWith('UUUUUUUUU')).toBe(true);

    const net = service.parse54FaceletString(solvedStr);
    expect(net).not.toBeNull();
    expect(net?.U[0][0].color).toBe(FACE_COLORS.U);

    // Invalid length returns null
    expect(service.parse54FaceletString('INVALID')).toBeNull();
  });

  it('generates share URL with state and moves and loads state from URL query parameters', () => {
    service.applyMove('R');
    service.applyMove('U');

    const shareUrl = service.getShareUrl();
    expect(shareUrl).toContain('state=');
    expect(shareUrl).toContain('moves=R_U');

    // Reset service and load from that URL
    service.reset();
    expect(service.isSolved()).toBe(true);

    const loaded = service.loadStateFromUrl(shareUrl);
    expect(loaded).toBe(true);
    expect(service.isSolved()).toBe(false);
    expect(service.moveHistory()).toEqual(['R', 'U']);

    // Test backwards compatibility with moves=... parameter
    service.reset();
    expect(service.isSolved()).toBe(true);
    const legacyMovesUrl = "http://localhost/?moves=R_U_R'_U'";
    const loadedLegacy = service.loadStateFromUrl(legacyMovesUrl);
    expect(loadedLegacy).toBe(true);
    expect(service.isSolved()).toBe(false);
    expect(service.moveHistory()).toEqual(['R', 'U', "R'", "U'"]);
  });

  it('supports undoLastMove and redoLastMove with moveHistory and redoHistory', () => {
    service.applyMove('R');
    service.applyMove('U');
    expect(service.moveHistory()).toEqual(['R', 'U']);
    expect(service.redoHistory()).toEqual([]);

    service.undoLastMove();
    expect(service.moveHistory()).toEqual(['R']);
    expect(service.redoHistory()).toEqual(['U']);

    service.undoLastMove();
    expect(service.isSolved()).toBe(true);
    expect(service.moveHistory()).toEqual([]);
    expect(service.redoHistory()).toEqual(['R', 'U']);

    service.redoLastMove();
    expect(service.isSolved()).toBe(false);
    expect(service.moveHistory()).toEqual(['R']);
    expect(service.redoHistory()).toEqual(['U']);
  });

  it('cancels out inverse moves and deletes them from moveHistory (g * g^-1 = e)', () => {
    // 1. Single inverse cancellation
    service.applyMove('R');
    expect(service.moveHistory()).toEqual(['R']);
    expect(service.lastMove()).toBe('R');

    service.applyMove("R'");
    expect(service.moveHistory()).toEqual([]);
    expect(service.lastMove()).toBe('e (Identity)');
    expect(service.isSolved()).toBe(true);

    // 2. Multi-move nested cancellation
    service.applyMove('F');
    service.applyMove('U');
    expect(service.moveHistory()).toEqual(['F', 'U']);

    service.applyMove("U'");
    expect(service.moveHistory()).toEqual(['F']);
    expect(service.lastMove()).toBe('F');

    service.applyMove("F'");
    expect(service.moveHistory()).toEqual([]);
    expect(service.lastMove()).toBe('e (Identity)');
    expect(service.isSolved()).toBe(true);

    // 3. Double turn cancellation: R2 followed by R2
    service.applyMove('R2');
    expect(service.moveHistory()).toEqual(['R2']);
    service.applyMove('R2');
    expect(service.moveHistory()).toEqual([]);
    expect(service.isSolved()).toBe(true);
  });

  it('merges consecutive turns on the same face modulo 4', () => {
    // R + R -> R2
    service.applyMove('R');
    service.applyMove('R');
    expect(service.moveHistory()).toEqual(['R2']);
    expect(service.lastMove()).toBe('R2');

    // R2 + R -> R'
    service.applyMove('R');
    expect(service.moveHistory()).toEqual(["R'"]);
    expect(service.lastMove()).toBe("R'");

    // R' + R2 -> R
    service.applyMove('R2');
    expect(service.moveHistory()).toEqual(['R']);
    expect(service.lastMove()).toBe('R');
  });

  it('correctly shares and restores a custom painted net from "Моето кубче"', () => {
    service.reset();
    service.resetCustomNetToSolved();
    service.setActivePage('custom');
    service.setActiveBrushColor('F');
    // Paint corner of U face with F color
    service.paintSticker('U', 0, 0);
    expect(service.isCustomNetDifferentFromSolved()).toBe(true);

    const shareUrl = service.getShareUrl();
    expect(shareUrl).toContain('state=');

    // Reset service
    service.reset();
    service.resetCustomNetToSolved();
    expect(service.isCustomNetDifferentFromSolved()).toBe(false);

    // Load from custom URL
    const loaded = service.loadStateFromUrl(shareUrl);
    expect(loaded).toBe(true);
    expect(service.customNet().U[0][0].color).toBe(FACE_COLORS.F);
  });

  it('keeps customNet and cubeState synchronized on moves, scrambles, and valid custom nets', () => {
    service.reset();
    service.applyAlgorithm("R U F'");
    expect(service.customNet()).toEqual(service.net2DFaces());

    service.scramble(10);
    expect(service.customNet()).toEqual(service.net2DFaces());

    // Valid custom net (twisted corner) syncs cubeState so validator & other pages see it
    const twisted = RubikGroupAlgebra.simulateCornerTwist(
      RubikGroupAlgebra.createIdentityState(),
      0,
      1,
    );
    const twistedNet = RubikGroupAlgebra.compute2DNet(twisted);
    service.setCustomNet(twistedNet);
    expect(service.orbitValidation().isValidOrbit).toBe(false);
    expect(service.orbitValidation().isCornerTwistValid).toBe(false);
  });

  it('keeps transition analysis consistent with previousState -> cubeState across merged and cancelled manual moves', () => {
    // 1. Turning R twice: moveHistory merges to R2, while the second step transition is R (ord=4, odd)
    service.applyMove('R');
    service.applyMove('R');
    expect(service.lastMove()).toBe('R2');
    const secondRAnalysis = service.analysis();
    expect(secondRAnalysis).not.toBeNull();
    expect(secondRAnalysis?.move).toBe('R');
    expect(secondRAnalysis?.order).toBe(4);
    expect(secondRAnalysis?.parity).toBe('odd');
    expect(secondRAnalysis?.cornerCycles[0].length).toBe(4);

    // 2. Inverse cancellation F -> U -> U': history reverts to F, while analysis shows U' just executed
    service.reset();
    service.applyMove('F');
    service.applyMove('U');
    service.applyMove("U'");
    expect(service.lastMove()).toBe('F');
    const cancelAnalysis = service.analysis();
    expect(cancelAnalysis).not.toBeNull();
    expect(cancelAnalysis?.move).toBe("U'");
    expect(cancelAnalysis?.order).toBe(4);
    expect(cancelAnalysis?.cornerCycles[0].elements).toContain('UFR');
    expect(cancelAnalysis?.cornerCycles[0].elements).not.toContain('DFR');

    // 3. Direct inverse from single turn (R -> R') still reports R' cycle before disappearing on reset()
    service.reset();
    service.applyMove('R');
    service.applyMove("R'");
    expect(service.isSolved()).toBe(true);
    expect(service.analysis()?.move).toBe("R'");
    service.reset();
    expect(service.analysis()).toBeNull();
  });

  it('tracks full cumulative permutation across consecutive manual turns without shrinking to only the last face', () => {
    expect(service.cycleScope()).toBe('cumulative');

    service.applyMove('R');
    service.applyMove('U');

    // Full state e -> R U affects 6 corners (4+4-2 shared) and 7 edges (4+4-1 shared), with ord(R U) = 105
    const fullAnal = service.activeCycleAnalysis();
    expect(fullAnal).not.toBeNull();
    expect(fullAnal?.move).toBe('R U');
    expect(fullAnal?.order).toBe(105);
    expect(fullAnal?.affectedCorners.length).toBe(6);
    expect(fullAnal?.affectedEdges.length).toBe(7);

    // Switching scope to 'last' isolates just the last U turn cleanly
    service.setCycleScope('last');
    const lastAnal = service.activeCycleAnalysis();
    expect(lastAnal?.move).toBe('U');
    expect(lastAnal?.order).toBe(4);
    expect(lastAnal?.affectedCorners.length).toBe(4);
  });

  it('keeps canSolve synced with solvability and custom net reconstruction validity', () => {
    service.reset();
    expect(service.canSolve()).toBe(false);

    // Legal non-solved scramble -> solvable
    service.applyAlgorithm("R U R' U'");
    expect(service.canSolve()).toBe(true);

    // Physically tampered unsolvable coset -> disabled
    service.tamperState('twist');
    expect(service.canSolve()).toBe(false);

    // On custom page, incomplete or mirrored custom nets disable Solve even if previous cubeState was scrambled
    service.reset();
    service.applyAlgorithm("R U R' U'");
    service.setActivePage('custom');
    expect(service.canSolve()).toBe(true);

    service.paintSticker('F', 0, 2, FACE_COLORS.R);
    expect(service.customReconstruction().success).toBe(false);
    expect(service.canSolve()).toBe(false);

    // Restoring a valid scrambled custom net re-enables Solve immediately
    const validScrambled = RubikGroupAlgebra.applyAlgorithm(
      RubikGroupAlgebra.createIdentityState(),
      "F R U' R'",
    );
    service.setCustomNet(RubikGroupAlgebra.compute2DNet(validScrambled));
    expect(service.customReconstruction().success).toBe(true);
    expect(service.canSolve()).toBe(true);
  });
});
