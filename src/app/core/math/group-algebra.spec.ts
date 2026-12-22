import { describe, expect, it } from 'vitest';
import { FACE_COLORS, RubikGroupAlgebra } from './group-algebra';
import { type StandardMove } from '../models/cube.models';

describe('RubikGroupAlgebra (Group Theory, Actions, Invariants & 2D Net)', () => {
  const initial = RubikGroupAlgebra.createIdentityState();

  describe('Elementary Moves, Slices & Element Orders', () => {
    it('satisfies g^4 = e for every quarter turn and g^2 = e for every half turn', () => {
      const quarterMoves: StandardMove[] = [
        'U',
        "U'",
        'D',
        "D'",
        'L',
        "L'",
        'R',
        "R'",
        'F',
        "F'",
        'B',
        "B'",
        'M',
        "M'",
        'E',
        "E'",
        'S',
        "S'",
      ];
      for (const m of quarterMoves) {
        let s = initial;
        for (let i = 0; i < 4; i++) s = RubikGroupAlgebra.applyMove(s, m);
        expect(RubikGroupAlgebra.isIdentity(s)).toBe(true);
        expect(RubikGroupAlgebra.computeElementOrder(m)).toBe(4);
      }

      const halfMoves: StandardMove[] = ['U2', 'D2', 'L2', 'R2', 'F2', 'B2', 'M2', 'E2', 'S2'];
      for (const m of halfMoves) {
        const s2 = RubikGroupAlgebra.applyMove(RubikGroupAlgebra.applyMove(initial, m), m);
        expect(RubikGroupAlgebra.isIdentity(s2)).toBe(true);
        expect(RubikGroupAlgebra.computeElementOrder(m)).toBe(2);
      }
    });

    it('handles unicode prime/double notation and unknown moves safely', () => {
      expect(RubikGroupAlgebra.parseAlgorithm('R’ U² F′ X')).toEqual(["R'", 'U2', "F'"]);
      expect(RubikGroupAlgebra.parseAlgorithm('   ')).toEqual([]);
      expect(RubikGroupAlgebra.applyMove(initial, 'UNKNOWN' as StandardMove)).toEqual(initial);
      expect(RubikGroupAlgebra.computeElementOrder('')).toBe(1);
    });

    it("verifies ord(R U R' U') = 6 and commutator parity is even", () => {
      const sexy = "R U R' U'";
      let s = RubikGroupAlgebra.cloneState(initial);
      for (let k = 1; k <= 5; k++) {
        s = RubikGroupAlgebra.applyAlgorithm(s, sexy);
        expect(RubikGroupAlgebra.isIdentity(s)).toBe(false);
      }
      s = RubikGroupAlgebra.applyAlgorithm(s, sexy);
      expect(RubikGroupAlgebra.isIdentity(s)).toBe(true);
      expect(RubikGroupAlgebra.computeElementOrder(sexy)).toBe(6);

      const after = RubikGroupAlgebra.applyAlgorithm(initial, sexy);
      const analysis = RubikGroupAlgebra.analyzeTransformation(initial, after, sexy);
      expect(analysis.parity).toBe('even');
      expect(analysis.order).toBe(6);
    });

    it('computes exact element order directly from CubeState transitions', () => {
      const algos = ['R', 'R2', 'R U', "M' U", "R U R' U'", 'M2 E2 S2', "F R U' R' U' R U R' F'"];
      for (const alg of algos) {
        const after = RubikGroupAlgebra.applyAlgorithm(initial, alg);
        const analysis = RubikGroupAlgebra.analyzeTransformation(initial, after, 'Ignored label');
        expect(analysis.order).toBe(RubikGroupAlgebra.computeElementOrder(alg));
      }
      expect(RubikGroupAlgebra.computeStateOrder(initial, initial)).toBe(1);
    });

    it('inverts algorithms and builds commutators & conjugates preserving order', () => {
      expect(RubikGroupAlgebra.invertAlgorithm("R U2 F'")).toBe("F U2 R'");
      expect(RubikGroupAlgebra.makeCommutator('R', 'U')).toBe("R U R' U'");
      expect(RubikGroupAlgebra.makeConjugate('F', "R U R' U'")).toBe("F R U R' U' F'");
      expect(RubikGroupAlgebra.makeCommutator('', 'U')).toBe('');
      expect(RubikGroupAlgebra.makeConjugate('', 'U')).toBe('U');

      const conj = RubikGroupAlgebra.makeConjugate('F', "R U R' U'");
      expect(RubikGroupAlgebra.computeElementOrder(conj)).toBe(6);
    });
  });

  describe('Group Actions, Orbits & Stabilizers', () => {
    it('computes transitive orbits of size 8 for corners and 12 for edges under G', () => {
      const cOrbit = RubikGroupAlgebra.computeOrbit('corner', 0, ['U', 'D', 'L', 'R', 'F', 'B']);
      expect(cOrbit.orbitPositions.length).toBe(8);
      expect(cOrbit.orbitNames.length).toBe(8);

      const eOrbit = RubikGroupAlgebra.computeOrbit('edge', 0, ['U', 'D', 'L', 'R', 'F', 'B']);
      expect(eOrbit.orbitPositions.length).toBe(12);
      expect(eOrbit.orbitNames.length).toBe(12);
    });

    it('keeps all 8 corners fixed under slice subgroup <M, E, S>', () => {
      let state = initial;
      for (const m of ['M', 'E', 'S', "M'", "E'", "S'"] as StandardMove[]) {
        state = RubikGroupAlgebra.applyMove(state, m);
        for (let i = 0; i < 8; i++) {
          expect(state.corners[i].pos).toBe(i);
          expect(state.corners[i].orientation).toBe(0);
        }
      }
    });

    it('inspects piece stabilizers accurately for both corners and edges', () => {
      const cornerRes = RubikGroupAlgebra.inspectPieceStabilizer('corner', 0, ['U', 'D', 'R', 'M']);
      expect(cornerRes.find((r) => r.move === 'D')?.fixesOrientation).toBe(true);
      expect(cornerRes.find((r) => r.move === 'R')?.fixesOrientation).toBe(true);
      expect(cornerRes.find((r) => r.move === 'M')?.fixesOrientation).toBe(true);
      expect(cornerRes.find((r) => r.move === 'U')?.fixesPos).toBe(false);

      const edgeRes = RubikGroupAlgebra.inspectPieceStabilizer('edge', 0, ['U', 'D', 'R', 'S']);
      expect(edgeRes.find((r) => r.move === 'D')?.fixesOrientation).toBe(true);
      expect(edgeRes.find((r) => r.move === 'R')?.fixesOrientation).toBe(true);
      expect(edgeRes.find((r) => r.move === 'S')?.fixesOrientation).toBe(true);
      expect(edgeRes.find((r) => r.move === 'U')?.fixesPos).toBe(false);
    });
  });

  describe('Solution Orbit & 12 Cosets Validation', () => {
    it('validates identity state as Coset #0 and detects twist, flip, and parity violations', () => {
      const valid = RubikGroupAlgebra.validateSolutionOrbit(initial);
      expect(valid.isValidOrbit).toBe(true);
      expect(valid.cosetIndex).toBe(0);

      const twisted = RubikGroupAlgebra.simulateCornerTwist(initial, 0, 1);
      const twistVal = RubikGroupAlgebra.validateSolutionOrbit(twisted);
      expect(twistVal.isValidOrbit).toBe(false);
      expect(twistVal.isCornerTwistValid).toBe(false);
      expect(twistVal.cornerTwistSum).toBe(1);
      expect(
        RubikGroupAlgebra.validateSolutionOrbit(RubikGroupAlgebra.repairToValidOrbit(twisted))
          .isValidOrbit,
      ).toBe(true);

      const flipped = RubikGroupAlgebra.simulateEdgeFlip(initial, 0);
      const flipVal = RubikGroupAlgebra.validateSolutionOrbit(flipped);
      expect(flipVal.isValidOrbit).toBe(false);
      expect(flipVal.isEdgeFlipValid).toBe(false);
      expect(flipVal.edgeFlipSum).toBe(1);
      expect(
        RubikGroupAlgebra.validateSolutionOrbit(RubikGroupAlgebra.repairToValidOrbit(flipped))
          .isValidOrbit,
      ).toBe(true);

      const swapped = RubikGroupAlgebra.simulatePieceSwap(initial);
      const swapVal = RubikGroupAlgebra.validateSolutionOrbit(swapped);
      expect(swapVal.isValidOrbit).toBe(false);
      expect(swapVal.isParityValid).toBe(false);
      expect(
        RubikGroupAlgebra.validateSolutionOrbit(RubikGroupAlgebra.repairToValidOrbit(swapped))
          .isValidOrbit,
      ).toBe(true);
    });

    it('constructs all 12 exact coset representatives via createCosetState', () => {
      for (let twist = 0; twist <= 2; twist++) {
        for (let flip = 0; flip <= 1; flip++) {
          for (const parityMismatch of [false, true]) {
            const state = RubikGroupAlgebra.createCosetState(
              initial,
              twist as 0 | 1 | 2,
              flip as 0 | 1,
              parityMismatch,
            );
            const v = RubikGroupAlgebra.validateSolutionOrbit(state);
            expect(v.cornerTwistSum).toBe(twist);
            expect(v.edgeFlipSum).toBe(flip);
            expect(v.isParityValid).toBe(!parityMismatch);
            expect(v.cosetIndex).toBe(twist * 4 + flip * 2 + (parityMismatch ? 1 : 0));
          }
        }
      }
    });
  });

  describe('2D Net Computation & Reconstruction', () => {
    it('computes accurate 2D net colors for identity, F, and R moves', () => {
      const net = RubikGroupAlgebra.compute2DNet(initial);
      expect(net.U[1][1].color).toBe(FACE_COLORS.U);
      expect(net.D[1][1].color).toBe(FACE_COLORS.D);
      expect(net.F[1][1].color).toBe(FACE_COLORS.F);
      expect(net.B[1][1].color).toBe(FACE_COLORS.B);
      expect(net.L[1][1].color).toBe(FACE_COLORS.L);
      expect(net.R[1][1].color).toBe(FACE_COLORS.R);

      const netF = RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.applyMove(initial, 'F'));
      expect(netF.U[2].map((x) => x.color)).toEqual([FACE_COLORS.L, FACE_COLORS.L, FACE_COLORS.L]);
      expect([netF.R[0][0].color, netF.R[1][0].color, netF.R[2][0].color]).toEqual([
        FACE_COLORS.U,
        FACE_COLORS.U,
        FACE_COLORS.U,
      ]);
      expect(netF.D[0].map((x) => x.color)).toEqual([FACE_COLORS.R, FACE_COLORS.R, FACE_COLORS.R]);
      expect([netF.L[0][2].color, netF.L[1][2].color, netF.L[2][2].color]).toEqual([
        FACE_COLORS.D,
        FACE_COLORS.D,
        FACE_COLORS.D,
      ]);

      const netR = RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.applyMove(initial, 'R'));
      expect([netR.U[0][2].color, netR.U[1][2].color, netR.U[2][2].color]).toEqual([
        FACE_COLORS.F,
        FACE_COLORS.F,
        FACE_COLORS.F,
      ]);
      expect([netR.B[0][0].color, netR.B[1][0].color, netR.B[2][0].color]).toEqual([
        FACE_COLORS.U,
        FACE_COLORS.U,
        FACE_COLORS.U,
      ]);
    });

    it('reconstructs valid, scrambled, twisted, and flipped 2D nets accurately', () => {
      const scrambled = RubikGroupAlgebra.applyAlgorithm(initial, "R U R' U' F2 D'");
      const rec = RubikGroupAlgebra.reconstructFrom2DNet(RubikGroupAlgebra.compute2DNet(scrambled));
      expect(rec.success).toBe(true);
      expect(rec.orbitValidation?.isValidOrbit).toBe(true);
      expect(rec.state).toEqual(scrambled);

      const twisted = RubikGroupAlgebra.simulateCornerTwist(initial, 0, 1);
      const recTwist = RubikGroupAlgebra.reconstructFrom2DNet(
        RubikGroupAlgebra.compute2DNet(twisted),
      );
      expect(recTwist.success).toBe(true);
      expect(recTwist.orbitValidation?.isValidOrbit).toBe(false);
      expect(recTwist.orbitValidation?.cornerTwistSum).toBe(1);

      const flipped = RubikGroupAlgebra.simulateEdgeFlip(initial, 0);
      const recFlip = RubikGroupAlgebra.reconstructFrom2DNet(
        RubikGroupAlgebra.compute2DNet(flipped),
      );
      expect(recFlip.success).toBe(true);
      expect(recFlip.orbitValidation?.isValidOrbit).toBe(false);
      expect(recFlip.orbitValidation?.edgeFlipSum).toBe(1);
    });

    it('returns structured ReconstructionError objects for all invalid net defects', () => {
      // 1. Invalid color count + duplicate corner color
      const badCount = RubikGroupAlgebra.compute2DNet(initial);
      badCount.D[0][0].color = FACE_COLORS.U;
      const r1 = RubikGroupAlgebra.reconstructFrom2DNet(badCount);
      expect(r1.success).toBe(false);
      expect(r1.isValidColorCount).toBe(false);
      expect(r1.errors.some((e) => e.code === 'INVALID_COLOR_COUNT')).toBe(true);

      // 2. Mirrored corner orientation (swap F and R on UFR -> valid 9x6 counts, impossible chirality)
      const mirrored = RubikGroupAlgebra.compute2DNet(initial);
      mirrored.F[0][2].color = FACE_COLORS.R;
      mirrored.R[0][0].color = FACE_COLORS.F;
      const r2 = RubikGroupAlgebra.reconstructFrom2DNet(mirrored);
      expect(r2.success).toBe(false);
      expect(r2.isValidColorCount).toBe(true);
      expect(r2.errors.some((e) => e.code === 'CORNER_MIRRORED' && e.slotName === 'UFR')).toBe(
        true,
      );

      // 3. Duplicate colors on a corner and on an edge
      const dupCorner = RubikGroupAlgebra.compute2DNet(initial);
      dupCorner.F[0][2].color = FACE_COLORS.U;
      const r3 = RubikGroupAlgebra.reconstructFrom2DNet(dupCorner);
      expect(r3.errors.some((e) => e.code === 'CORNER_DUPLICATE_COLORS')).toBe(true);

      const dupEdge = RubikGroupAlgebra.compute2DNet(initial);
      dupEdge.F[0][1].color = FACE_COLORS.U;
      const r4 = RubikGroupAlgebra.reconstructFrom2DNet(dupEdge);
      expect(r4.errors.some((e) => e.code === 'EDGE_DUPLICATE_COLORS')).toBe(true);

      // 4. Impossible opposite colors on corner (U + D) and edge (U + D)
      const oppNet = RubikGroupAlgebra.compute2DNet(initial);
      oppNet.F[0][0].color = FACE_COLORS.D;
      oppNet.F[0][1].color = FACE_COLORS.D;
      const r5 = RubikGroupAlgebra.reconstructFrom2DNet(oppNet);
      expect(r5.errors.some((e) => e.code === 'CORNER_IMPOSSIBLE_COLORS')).toBe(true);
      expect(r5.errors.some((e) => e.code === 'EDGE_IMPOSSIBLE_COLORS')).toBe(true);

      // 5. Unidentified blank stickers
      const blankNet = RubikGroupAlgebra.compute2DNet(initial);
      blankNet.U[0][0].color = '#1e293b';
      blankNet.U[0][1].color = '#1e293b';
      const r6 = RubikGroupAlgebra.reconstructFrom2DNet(blankNet);
      expect(r6.errors.some((e) => e.code === 'CORNER_UNIDENTIFIED')).toBe(true);
      expect(r6.errors.some((e) => e.code === 'EDGE_UNIDENTIFIED')).toBe(true);

      // 6. Duplicate corner piece & duplicate edge piece
      const dupPieces = RubikGroupAlgebra.compute2DNet(initial);
      // Copy UFL (U[2][0], F[0][0], L[0][2]) into UFR (U[2][2], R[0][0], F[0][2])
      dupPieces.U[2][2].color = FACE_COLORS.U;
      dupPieces.R[0][0].color = FACE_COLORS.F;
      dupPieces.F[0][2].color = FACE_COLORS.L;
      // Copy UF (U[2][1], F[0][1]) into UR (U[1][2], R[0][1])
      dupPieces.U[1][2].color = FACE_COLORS.U;
      dupPieces.R[0][1].color = FACE_COLORS.F;
      const r7 = RubikGroupAlgebra.reconstructFrom2DNet(dupPieces);
      expect(r7.errors.some((e) => e.code === 'CORNER_DUPLICATE_PIECE')).toBe(true);
      expect(r7.errors.some((e) => e.code === 'EDGE_DUPLICATE_PIECE')).toBe(true);

      // 7. Missing face data
      const brokenNet = { ...RubikGroupAlgebra.compute2DNet(initial) } as Record<string, unknown>;
      delete brokenNet['B'];
      const r8 = RubikGroupAlgebra.reconstructFrom2DNet(
        brokenNet as unknown as ReturnType<typeof RubikGroupAlgebra.compute2DNet>,
      );
      expect(r8.errors.some((e) => e.code === 'MISSING_FACE' && e.face === 'B')).toBe(true);
    });
  });
});
