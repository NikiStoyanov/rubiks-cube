import { describe, expect, it } from 'vitest';
import { RubikGroupAlgebra } from './group-algebra';
import { TUTORIAL_STEPS } from '../../features/tutorial/data/tutorial-steps.data';
import { type CubeState, type StandardMove } from '../models/cube.models';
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
    expect(RubikGroupAlgebra.isIdentity(s8)).toBe(true);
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
    tampered.corners[0].orientation = 1;
    const result = CubeSolver.solve(tampered);

    expect(result.isValid).toBe(false);
    expect(result.isAlreadySolved).toBe(false);
  });

  it('solves single-trigger and last-layer states cleanly with wasAlreadySolved flags', () => {
    const sune = RubikGroupAlgebra.applyAlgorithm(
      RubikGroupAlgebra.createIdentityState(),
      "R U R' U R U2 R'",
    );
    const res = CubeSolver.solve(sune);
    expect(res.isAlreadySolved).toBe(false);
    verifyStageInvariants(res);

    const end = applyMoves(sune, res.allMoves);
    expect(RubikGroupAlgebra.isIdentity(end)).toBe(true);
    for (let i = 0; i < 5; i++) {
      expect(res.stages[i].moves.length).toBe(0);
      expect(res.stages[i].wasAlreadySolved).toBe(true);
    }
    expect(res.stages[5].wasAlreadySolved).toBe(false);
  });

  it('solves Sexy Move, Superflip, and H-Perm slice scrambles through all 8 tutorial stages', () => {
    for (const alg of [
      "R U R' U'",
      'M2 U M2 U2 M2 U M2',
      "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
    ]) {
      const start = RubikGroupAlgebra.applyAlgorithm(RubikGroupAlgebra.createIdentityState(), alg);
      const res = CubeSolver.solve(start);
      verifyStageInvariants(res);
      expect(RubikGroupAlgebra.isIdentity(applyMoves(start, res.allMoves))).toBe(true);
    }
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
      if (RubikGroupAlgebra.isIdentity(state)) continue;

      const s0 = performance.now();
      const result = CubeSolver.solve(state);
      solveMs += performance.now() - s0;

      verifyStageInvariants(result);

      let replay = RubikGroupAlgebra.cloneState(state);
      for (const stage of result.stages) {
        replay = applyMoves(replay, stage.moves);
        expect(RubikGroupAlgebra.isIdentity(stage.stateAfter)).toBe(
          RubikGroupAlgebra.isIdentity(replay),
        );
      }
      expect(RubikGroupAlgebra.isIdentity(replay)).toBe(true);
    }
    expect(solveMs).toBeLessThan(1500);
  });
});
