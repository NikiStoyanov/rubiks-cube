import { RubikGroupAlgebra, TUTORIAL_STEPS } from './group-algebra';
import { type CubeState, type StandardMove } from '../types/cube';
import { CubeSolver, type SolveResult } from './cube-solver';

describe('CubeSolver (Tutorial 8-Stage Solver)', () => {
  const applyMoves = (start: CubeState, moves: StandardMove[]) => {
    let cur = RubikGroupAlgebra.cloneState(start);
    for (const m of moves) {
      cur = RubikGroupAlgebra.applyMove(cur, m);
    }
    return cur;
  };

  const verifyStageInvariants = (result: SolveResult) => {
    expect(result.stages.length).toBe(8);
    expect(result.stages.map((s) => s.stageId)).toEqual(TUTORIAL_STEPS.map((s) => s.id));
    expect(result.stages.map((s) => s.stageNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    // Stage 1: either White Cross already solved or all 4 white edges form the U Daisy
    const s1 = result.stages[0].stateAfter;
    const crossDone1 = [8, 9, 10, 11].every(
      (id) => s1.edges[id].pos === id && s1.edges[id].orientation === 0,
    );
    const daisyDone1 = [8, 9, 10, 11].every(
      (id) => s1.edges[id].pos < 4 && s1.edges[id].orientation === 0,
    );
    expect(crossDone1 || daisyDone1).toBe(true);

    // Stage 2: White Cross complete on D
    const s2 = result.stages[1].stateAfter;
    for (const id of [8, 9, 10, 11]) {
      expect(s2.edges[id].pos).toBe(id);
      expect(s2.edges[id].orientation).toBe(0);
    }

    // Stage 3: First Layer complete
    const s3 = result.stages[2].stateAfter;
    for (const id of [4, 5, 6, 7]) {
      expect(s3.corners[id].pos).toBe(id);
      expect(s3.corners[id].orientation).toBe(0);
    }

    // Stage 4: Middle Layer (F2L) complete
    const s4 = result.stages[3].stateAfter;
    for (const id of [4, 5, 6, 7, 8, 9, 10, 11]) {
      expect(s4.edges[id].pos).toBe(id);
      expect(s4.edges[id].orientation).toBe(0);
    }

    // Stage 5: Yellow Cross complete
    const s5 = result.stages[4].stateAfter;
    for (const id of [0, 1, 2, 3]) {
      const slot = s5.edges.findIndex((e) => e.pos === id);
      expect(s5.edges[slot].orientation).toBe(0);
    }

    // Stage 6: Yellow Face complete
    const s6 = result.stages[5].stateAfter;
    for (const id of [0, 1, 2, 3]) {
      const cIdx = s6.corners.findIndex((c) => c.pos === id);
      expect(s6.corners[cIdx].orientation).toBe(0);
    }

    // Stage 7: Yellow Corners Positioned & Oriented
    const s7 = result.stages[6].stateAfter;
    for (const id of [0, 1, 2, 3]) {
      expect(s7.corners[id].pos).toBe(id);
      expect(s7.corners[id].orientation).toBe(0);
    }

    // Stage 8: Full Cube Solved
    const s8 = result.stages[7].stateAfter;
    expect(CubeSolver.isSolvedState(s8)).toBe(true);
  };

  it('recognizes an already solved cube immediately', () => {
    const id = RubikGroupAlgebra.createIdentityState();
    const result = CubeSolver.solve(id);

    expect(result.isValid).toBe(true);
    expect(result.isAlreadySolved).toBe(true);
    expect(result.totalMoves).toBe(0);
    expect(result.stages.length).toBe(0);
  });

  it('safely marks an unsolvable tampered cube as invalid without hanging', () => {
    const tampered = RubikGroupAlgebra.createIdentityState();
    tampered.corners[0].orientation = 1; // Single corner twist breaks solvability
    const result = CubeSolver.solve(tampered);

    expect(result.isValid).toBe(false);
    expect(result.isAlreadySolved).toBe(false);
  });

  it('compresses redundant moves accurately', () => {
    expect(CubeSolver.compressMoves(['U', 'U'])).toEqual(['U2']);
    expect(CubeSolver.compressMoves(['R', "R'"])).toEqual([]);
    expect(CubeSolver.compressMoves(['F', 'F2'])).toEqual(["F'"]);
    expect(CubeSolver.compressMoves(['U2', 'U2'])).toEqual([]);
    expect(CubeSolver.compressMoves(['R', 'U', "U'"])).toEqual(['R']);
  });

  it('solves simple single-trigger and last-layer states cleanly', () => {
    const sune = RubikGroupAlgebra.applyAlgorithm(
      RubikGroupAlgebra.createIdentityState(),
      "R U R' U R U2 R'",
    );
    const res = CubeSolver.solve(sune);
    expect(res.isAlreadySolved).toBe(false);
    verifyStageInvariants(res);

    const end = applyMoves(sune, res.allMoves);
    expect(CubeSolver.isSolvedState(end)).toBe(true);
    // White Daisy through Yellow Cross already satisfied -> 0 moves in stages 1..5
    expect(res.stages[0].moves.length).toBe(0);
    expect(res.stages[1].moves.length).toBe(0);
    expect(res.stages[2].moves.length).toBe(0);
    expect(res.stages[3].moves.length).toBe(0);
    expect(res.stages[4].moves.length).toBe(0);
  });

  it('solves the classic Sexy Move and H-Perm slice scrambles through all 8 tutorial stages', () => {
    const sexyState = RubikGroupAlgebra.applyAlgorithm(
      RubikGroupAlgebra.createIdentityState(),
      "R U R' U'",
    );
    const sexyResult = CubeSolver.solve(sexyState);
    verifyStageInvariants(sexyResult);
    expect(CubeSolver.isSolvedState(applyMoves(sexyState, sexyResult.allMoves))).toBe(true);

    const hPermState = RubikGroupAlgebra.applyAlgorithm(
      RubikGroupAlgebra.createIdentityState(),
      'M2 U M2 U2 M2 U M2',
    );
    const hPermResult = CubeSolver.solve(hPermState);
    verifyStageInvariants(hPermResult);
    expect(CubeSolver.isSolvedState(applyMoves(hPermState, hPermResult.allMoves))).toBe(true);
  });

  it('solves 50 deterministic random scrambles reliably under minimal time budget', () => {
    const basicMoves: StandardMove[] = [
      'U',
      "U'",
      'U2',
      'D',
      "D'",
      'D2',
      'F',
      "F'",
      'F2',
      'B',
      "B'",
      'B2',
      'L',
      "L'",
      'L2',
      'R',
      "R'",
      'R2',
    ];

    let seed = 987654321;
    const rand = (n: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };

    let solveMs = 0;
    for (let trial = 0; trial < 50; trial++) {
      let state = RubikGroupAlgebra.createIdentityState();
      for (let m = 0; m < 25; m++) {
        state = RubikGroupAlgebra.applyMove(state, basicMoves[rand(basicMoves.length)]);
      }
      if (CubeSolver.isSolvedState(state)) continue;

      const s0 = performance.now();
      const result = CubeSolver.solve(state);
      solveMs += performance.now() - s0;

      verifyStageInvariants(result);

      let replay = RubikGroupAlgebra.cloneState(state);
      for (const stage of result.stages) {
        replay = applyMoves(replay, stage.moves);
        expect(CubeSolver.isSolvedState(stage.stateAfter)).toBe(CubeSolver.isSolvedState(replay));
      }
      expect(CubeSolver.isSolvedState(replay)).toBe(true);
    }
    // 50 full 25-move random solves should complete comfortably in minimal time even under parallel worker contention
    expect(solveMs).toBeLessThan(1000);
  });
});
