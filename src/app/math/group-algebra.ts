import {
  CornerPiece,
  EdgePiece,
  CenterPiece,
  CubeState,
  FaceName,
  StandardMove,
  MoveAnalysis,
  Net2DFaces,
  Facelet2D,
  PieceType,
  SubgroupPreset,
  AlgorithmPreset,
} from '../types/cube';
import { Permutation } from './permutation';

export const FACE_COLORS: Record<FaceName, string> = {
  U: '#eab308', // Yellow (Top face in standard speedcubing & CFOP/LBL)
  D: '#f8fafc', // White (Bottom face / First Layer)
  F: '#22c55e', // Green
  B: '#3b82f6', // Blue
  L: '#f97316', // Orange
  R: '#ef4444', // Red
};

export const FACE_NAMES: readonly FaceName[] = ['U', 'D', 'F', 'B', 'L', 'R'];

export const CORNER_ORIENTED_FACES: readonly (readonly FaceName[])[] = [
  ['U', 'L', 'F'], // 0: UFL
  ['U', 'F', 'R'], // 1: UFR
  ['U', 'R', 'B'], // 2: UBR
  ['U', 'B', 'L'], // 3: UBL
  ['D', 'F', 'L'], // 4: DFL
  ['D', 'R', 'F'], // 5: DFR
  ['D', 'B', 'R'], // 6: DBR
  ['D', 'L', 'B'], // 7: DBL
];

export const INITIAL_CORNERS: readonly Omit<CornerPiece, 'pos' | 'orientation'>[] = [
  { id: 0, name: 'UFL', homePos: { x: -1, y: 1, z: 1 }, faces: ['U', 'F', 'L'] },
  { id: 1, name: 'UFR', homePos: { x: 1, y: 1, z: 1 }, faces: ['U', 'F', 'R'] },
  { id: 2, name: 'UBR', homePos: { x: 1, y: 1, z: -1 }, faces: ['U', 'B', 'R'] },
  { id: 3, name: 'UBL', homePos: { x: -1, y: 1, z: -1 }, faces: ['U', 'B', 'L'] },
  { id: 4, name: 'DFL', homePos: { x: -1, y: -1, z: 1 }, faces: ['D', 'F', 'L'] },
  { id: 5, name: 'DFR', homePos: { x: 1, y: -1, z: 1 }, faces: ['D', 'F', 'R'] },
  { id: 6, name: 'DBR', homePos: { x: 1, y: -1, z: -1 }, faces: ['D', 'B', 'R'] },
  { id: 7, name: 'DBL', homePos: { x: -1, y: -1, z: -1 }, faces: ['D', 'B', 'L'] },
];

export const INITIAL_EDGES: readonly Omit<EdgePiece, 'pos' | 'orientation'>[] = [
  { id: 0, name: 'UF', homePos: { x: 0, y: 1, z: 1 }, faces: ['U', 'F'] },
  { id: 1, name: 'UR', homePos: { x: 1, y: 1, z: 0 }, faces: ['U', 'R'] },
  { id: 2, name: 'UB', homePos: { x: 0, y: 1, z: -1 }, faces: ['U', 'B'] },
  { id: 3, name: 'UL', homePos: { x: -1, y: 1, z: 0 }, faces: ['U', 'L'] },
  { id: 4, name: 'FL', homePos: { x: -1, y: 0, z: 1 }, faces: ['F', 'L'] },
  { id: 5, name: 'FR', homePos: { x: 1, y: 0, z: 1 }, faces: ['F', 'R'] },
  { id: 6, name: 'BR', homePos: { x: 1, y: 0, z: -1 }, faces: ['B', 'R'] },
  { id: 7, name: 'BL', homePos: { x: -1, y: 0, z: -1 }, faces: ['B', 'L'] },
  { id: 8, name: 'DF', homePos: { x: 0, y: -1, z: 1 }, faces: ['D', 'F'] },
  { id: 9, name: 'DR', homePos: { x: 1, y: -1, z: 0 }, faces: ['D', 'R'] },
  { id: 10, name: 'DB', homePos: { x: 0, y: -1, z: -1 }, faces: ['D', 'B'] },
  { id: 11, name: 'DL', homePos: { x: -1, y: -1, z: 0 }, faces: ['D', 'L'] },
];

export const INITIAL_CENTERS: readonly CenterPiece[] = [
  { id: 0, name: 'U', homePos: { x: 0, y: 1, z: 0 } },
  { id: 1, name: 'D', homePos: { x: 0, y: -1, z: 0 } },
  { id: 2, name: 'F', homePos: { x: 0, y: 0, z: 1 } },
  { id: 3, name: 'B', homePos: { x: 0, y: 0, z: -1 } },
  { id: 4, name: 'L', homePos: { x: -1, y: 0, z: 0 } },
  { id: 5, name: 'R', homePos: { x: 1, y: 0, z: 0 } },
];

export interface FaceTurnDef {
  cornerCycle: [number, number, number, number];
  cornerDeltaO: [number, number, number, number];
  edgeCycle: [number, number, number, number];
  edgeFlip: [number, number, number, number];
}

export const BASE_TURNS: Record<FaceName, FaceTurnDef> = {
  U: {
    cornerCycle: [0, 3, 2, 1],
    cornerDeltaO: [0, 0, 0, 0],
    edgeCycle: [0, 3, 2, 1],
    edgeFlip: [0, 0, 0, 0],
  },
  D: {
    cornerCycle: [4, 5, 6, 7],
    cornerDeltaO: [0, 0, 0, 0],
    edgeCycle: [8, 9, 10, 11],
    edgeFlip: [0, 0, 0, 0],
  },
  F: {
    cornerCycle: [0, 1, 5, 4],
    cornerDeltaO: [2, 1, 2, 1],
    edgeCycle: [0, 5, 8, 4],
    edgeFlip: [1, 1, 1, 1],
  },
  B: {
    cornerCycle: [2, 3, 7, 6],
    cornerDeltaO: [2, 1, 2, 1],
    edgeCycle: [2, 7, 10, 6],
    edgeFlip: [1, 1, 1, 1],
  },
  L: {
    cornerCycle: [3, 0, 4, 7],
    cornerDeltaO: [2, 1, 2, 1],
    edgeCycle: [3, 4, 11, 7],
    edgeFlip: [0, 0, 0, 0],
  },
  R: {
    cornerCycle: [1, 2, 6, 5],
    cornerDeltaO: [2, 1, 2, 1],
    edgeCycle: [1, 6, 9, 5],
    edgeFlip: [0, 0, 0, 0],
  },
};

/**
 * Result structure for verifying Cauchy's Theorem on a group element g.
 */
export interface CauchyTheoremWitness {
  element: string;
  order: number;
  primeDivisors: number[];
  subgroups: {
    prime: number;
    witnessAlgorithm: string;
    witnessOrder: number;
    isSubgroupGenerated: boolean;
  }[];
}

export interface OrbitValidationResult {
  isValidOrbit: boolean;
  cornerTwistSum: number;
  isCornerTwistValid: boolean;
  edgeFlipSum: number;
  isEdgeFlipValid: boolean;
  cornerParity: 'even' | 'odd';
  edgeParity: 'even' | 'odd';
  isParityValid: boolean;
  cosetIndex: number;
  totalPhysicalStates: string;
  validOrbitStates: string;
  solvabilityProbability: string;
}

export interface ReconstructionResult {
  success: boolean;
  state?: CubeState;
  errors: string[];
  colorCounts: Record<FaceName, number>;
  isValidColorCount: boolean;
  orbitValidation?: OrbitValidationResult;
  invalidPieces: {
    type: 'corner' | 'edge';
    slotName: string;
    faces: FaceName[];
    colors: string[];
    reason: string;
  }[];
}

/**
 * Pure Algebraic Core for Rubik's Group G.
 * Operates purely on algebraic structures (permutations, group actions, cosets, invariants).
 */
export class RubikGroupAlgebra {
  /**
   * The order of the Rubik's Cube Group:
   * |G| = 2^27 * 3^14 * 5^3 * 7^2 * 11 = 43,252,003,274,489,856,000.
   */
  static readonly GROUP_ORDER_BIGINT = 43252003274489856000n;
  static readonly PRIME_DIVISORS: readonly number[] = [2, 3, 5, 7, 11];

  /**
   * Factory for creating initial identity state e \in G.
   */
  static createIdentityState(): CubeState {
    return {
      corners: INITIAL_CORNERS.map((c) => ({
        ...c,
        pos: c.id,
        orientation: 0,
      })),
      edges: INITIAL_EDGES.map((e) => ({
        ...e,
        pos: e.id,
        orientation: 0,
      })),
      centers: INITIAL_CENTERS.map((c) => ({ ...c })),
    };
  }

  /**
   * Deep clone of a cube state.
   */
  static cloneState(state: CubeState): CubeState {
    return {
      corners: state.corners.map((c) => ({ ...c })),
      edges: state.edges.map((e) => ({ ...e })),
      centers: state.centers.map((c) => ({ ...c })),
    };
  }

  /**
   * Check if state is equal to identity e (or to another state).
   */
  static isIdentity(state: CubeState, reference: CubeState = RubikGroupAlgebra.createIdentityState()): boolean {
    for (let i = 0; i < 8; i++) {
      if (
        state.corners[i].pos !== reference.corners[i].pos ||
        state.corners[i].orientation !== reference.corners[i].orientation
      ) {
        return false;
      }
    }
    for (let i = 0; i < 12; i++) {
      if (
        state.edges[i].pos !== reference.edges[i].pos ||
        state.edges[i].orientation !== reference.edges[i].orientation
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Apply a single clockwise base face turn.
   */
  static applyBaseTurn(state: CubeState, face: FaceName): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const def = BASE_TURNS[face];

    const cornerAtPos = new Array<number>(8).fill(-1);
    state.corners.forEach((c) => {
      cornerAtPos[c.pos] = c.id;
    });

    const [c0, c1, c2, c3] = def.cornerCycle;
    const [do0, do1, do2, do3] = def.cornerDeltaO;

    const id0 = cornerAtPos[c0];
    const id1 = cornerAtPos[c1];
    const id2 = cornerAtPos[c2];
    const id3 = cornerAtPos[c3];

    next.corners[id0].pos = c1;
    next.corners[id0].orientation = (next.corners[id0].orientation + do0) % 3;

    next.corners[id1].pos = c2;
    next.corners[id1].orientation = (next.corners[id1].orientation + do1) % 3;

    next.corners[id2].pos = c3;
    next.corners[id2].orientation = (next.corners[id2].orientation + do2) % 3;

    next.corners[id3].pos = c0;
    next.corners[id3].orientation = (next.corners[id3].orientation + do3) % 3;

    const edgeAtPos = new Array<number>(12).fill(-1);
    state.edges.forEach((e) => {
      edgeAtPos[e.pos] = e.id;
    });

    const [e0, e1, e2, e3] = def.edgeCycle;
    const [ef0, ef1, ef2, ef3] = def.edgeFlip;

    const eid0 = edgeAtPos[e0];
    const eid1 = edgeAtPos[e1];
    const eid2 = edgeAtPos[e2];
    const eid3 = edgeAtPos[e3];

    next.edges[eid0].pos = e1;
    next.edges[eid0].orientation = (next.edges[eid0].orientation + ef0) % 2;

    next.edges[eid1].pos = e2;
    next.edges[eid1].orientation = (next.edges[eid1].orientation + ef1) % 2;

    next.edges[eid2].pos = e3;
    next.edges[eid2].orientation = (next.edges[eid2].orientation + ef2) % 2;

    next.edges[eid3].pos = e0;
    next.edges[eid3].orientation = (next.edges[eid3].orientation + ef3) % 2;

    return next;
  }

  /**
   * Apply any standard move (face turns or slices) algebraically.
   */
  static applyMove(state: CubeState, move: StandardMove | string): CubeState {
    let s = RubikGroupAlgebra.cloneState(state);
    const cleanMove = move.trim();

    if (cleanMove.startsWith('M')) {
      const times = cleanMove === "M'" ? 3 : cleanMove === 'M2' ? 2 : 1;
      for (let i = 0; i < times; i++) s = RubikGroupAlgebra.applySliceM(s);
      return s;
    }
    if (cleanMove.startsWith('E')) {
      const times = cleanMove === "E'" ? 3 : cleanMove === 'E2' ? 2 : 1;
      for (let i = 0; i < times; i++) s = RubikGroupAlgebra.applySliceE(s);
      return s;
    }
    if (cleanMove.startsWith('S')) {
      const times = cleanMove === "S'" ? 3 : cleanMove === 'S2' ? 2 : 1;
      for (let i = 0; i < times; i++) s = RubikGroupAlgebra.applySliceS(s);
      return s;
    }

    const face = cleanMove[0] as FaceName;
    if (!BASE_TURNS[face]) return s;

    const isInverse = cleanMove.includes("'");
    const isDouble = cleanMove.includes('2');
    const count = isDouble ? 2 : isInverse ? 3 : 1;

    for (let i = 0; i < count; i++) {
      s = RubikGroupAlgebra.applyBaseTurn(s, face);
    }
    return s;
  }

  private static applySliceM(state: CubeState): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const edgeAtPos = new Array<number>(12).fill(-1);
    state.edges.forEach((e) => (edgeAtPos[e.pos] = e.id));

    const [e0, e1, e2, e3] = [0, 8, 10, 2];
    const [eid0, eid1, eid2, eid3] = [edgeAtPos[e0], edgeAtPos[e1], edgeAtPos[e2], edgeAtPos[e3]];

    next.edges[eid0].pos = e1;
    next.edges[eid0].orientation = (next.edges[eid0].orientation + 1) % 2;
    next.edges[eid1].pos = e2;
    next.edges[eid1].orientation = (next.edges[eid1].orientation + 1) % 2;
    next.edges[eid2].pos = e3;
    next.edges[eid2].orientation = (next.edges[eid2].orientation + 1) % 2;
    next.edges[eid3].pos = e0;
    next.edges[eid3].orientation = (next.edges[eid3].orientation + 1) % 2;

    return next;
  }

  private static applySliceE(state: CubeState): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const edgeAtPos = new Array<number>(12).fill(-1);
    state.edges.forEach((e) => (edgeAtPos[e.pos] = e.id));

    const [e0, e1, e2, e3] = [4, 7, 6, 5];
    const [eid0, eid1, eid2, eid3] = [edgeAtPos[e0], edgeAtPos[e1], edgeAtPos[e2], edgeAtPos[e3]];

    next.edges[eid0].pos = e1;
    next.edges[eid0].orientation = (next.edges[eid0].orientation + 1) % 2;
    next.edges[eid1].pos = e2;
    next.edges[eid1].orientation = (next.edges[eid1].orientation + 1) % 2;
    next.edges[eid2].pos = e3;
    next.edges[eid2].orientation = (next.edges[eid2].orientation + 1) % 2;
    next.edges[eid3].pos = e0;
    next.edges[eid3].orientation = (next.edges[eid3].orientation + 1) % 2;

    return next;
  }

  private static applySliceS(state: CubeState): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const edgeAtPos = new Array<number>(12).fill(-1);
    state.edges.forEach((e) => (edgeAtPos[e.pos] = e.id));

    const [e0, e1, e2, e3] = [1, 9, 11, 3];
    const [eid0, eid1, eid2, eid3] = [edgeAtPos[e0], edgeAtPos[e1], edgeAtPos[e2], edgeAtPos[e3]];

    next.edges[eid0].pos = e1;
    next.edges[eid0].orientation = (next.edges[eid0].orientation + 1) % 2;
    next.edges[eid1].pos = e2;
    next.edges[eid1].orientation = (next.edges[eid1].orientation + 1) % 2;
    next.edges[eid2].pos = e3;
    next.edges[eid2].orientation = (next.edges[eid2].orientation + 1) % 2;
    next.edges[eid3].pos = e0;
    next.edges[eid3].orientation = (next.edges[eid3].orientation + 1) % 2;

    return next;
  }

  /**
   * Parse an algorithm string into standard moves.
   */
  static parseAlgorithm(alg: string): StandardMove[] {
    if (!alg) return [];
    const regex = /([UDFBLRMES]['2]?)/gi;
    const matches = alg.match(regex);
    if (!matches) return [];
    return matches.map((m) => {
      const face = m[0].toUpperCase();
      const rest = m.slice(1);
      return `${face}${rest}` as StandardMove;
    });
  }

  /**
   * Apply an algorithm (sequence of moves) algebraically.
   */
  static applyAlgorithm(state: CubeState, alg: string | readonly StandardMove[]): CubeState {
    const moves = typeof alg === 'string' ? RubikGroupAlgebra.parseAlgorithm(alg) : alg;
    let current = state;
    for (const m of moves) {
      current = RubikGroupAlgebra.applyMove(current, m);
    }
    return current;
  }

  /**
   * Invert an algorithm: (g_1 g_2 ... g_k)^{-1} = g_k^{-1} ... g_1^{-1}.
   */
  static invertAlgorithm(alg: string | readonly StandardMove[]): string {
    const moves = typeof alg === 'string' ? RubikGroupAlgebra.parseAlgorithm(alg) : alg;
    const invMoves = moves.slice().reverse().map((m) => {
      if (m.endsWith('2')) return m;
      if (m.endsWith("'")) return m[0] as StandardMove;
      return `${m}'` as StandardMove;
    });
    return invMoves.join(' ');
  }

  /**
   * Construct group commutator [A, B] = A B A^{-1} B^{-1}.
   */
  static makeCommutator(algoA: string, algoB: string): string {
    const invA = RubikGroupAlgebra.invertAlgorithm(algoA);
    const invB = RubikGroupAlgebra.invertAlgorithm(algoB);
    return `${algoA} ${algoB} ${invA} ${invB}`.trim();
  }

  /**
   * Construct conjugate A B A^{-1}.
   */
  static makeConjugate(setupA: string, opB: string): string {
    const invA = RubikGroupAlgebra.invertAlgorithm(setupA);
    return `${setupA} ${opB} ${invA}`.trim();
  }

  /**
   * Compute exact element order ord(g) in the Rubik's cube group.
   * Max possible order in G is 1260.
   */
  static computeElementOrder(algo: string): number {
    const moves = RubikGroupAlgebra.parseAlgorithm(algo);
    if (moves.length === 0) return 1;

    const initial = RubikGroupAlgebra.createIdentityState();
    let current = RubikGroupAlgebra.cloneState(initial);
    let order = 0;

    for (let k = 1; k <= 1260; k++) {
      current = RubikGroupAlgebra.applyAlgorithm(current, moves);
      if (RubikGroupAlgebra.isIdentity(current, initial)) {
        order = k;
        break;
      }
    }

    return order > 0 ? order : 1260;
  }

  /**
   * Construct the Permutation object representing the action on corners.
   */
  static getCornerPermutation(beforeState: CubeState, afterState: CubeState): Permutation {
    const cornerAtBefore = new Array<number>(8).fill(0);
    beforeState.corners.forEach((c) => (cornerAtBefore[c.pos] = c.id));

    const mapping = new Array<number>(8);
    for (let p = 0; p < 8; p++) {
      const id = cornerAtBefore[p];
      mapping[p] = afterState.corners[id].pos;
    }
    return new Permutation(mapping);
  }

  /**
   * Construct the Permutation object representing the action on edges.
   */
  static getEdgePermutation(beforeState: CubeState, afterState: CubeState): Permutation {
    const edgeAtBefore = new Array<number>(12).fill(0);
    beforeState.edges.forEach((e) => (edgeAtBefore[e.pos] = e.id));

    const mapping = new Array<number>(12);
    for (let p = 0; p < 12; p++) {
      const id = edgeAtBefore[p];
      mapping[p] = afterState.edges[id].pos;
    }
    return new Permutation(mapping);
  }

  /**
   * Analyze the transformation between two states.
   */
  static analyzeTransformation(
    beforeState: CubeState,
    afterState: CubeState,
    moveName: string
  ): MoveAnalysis {
    const cornerLabels = INITIAL_CORNERS.map((c) => c.name);
    const edgeLabels = INITIAL_EDGES.map((e) => e.name);

    const cornerPerm = RubikGroupAlgebra.getCornerPermutation(beforeState, afterState);
    const edgePerm = RubikGroupAlgebra.getEdgePermutation(beforeState, afterState);

    const cornerCycles = cornerPerm.getDisjointCycles(cornerLabels);
    const edgeCycles = edgePerm.getDisjointCycles(edgeLabels);

    const fixedCorners: string[] = [];
    const affectedCorners: string[] = [];
    for (let i = 0; i < 8; i++) {
      const cBefore = beforeState.corners[i];
      const cAfter = afterState.corners[i];
      if (cBefore.pos === cAfter.pos && cBefore.orientation === cAfter.orientation) {
        fixedCorners.push(cBefore.name);
      } else {
        affectedCorners.push(cBefore.name);
      }
    }

    const fixedEdges: string[] = [];
    const affectedEdges: string[] = [];
    for (let i = 0; i < 12; i++) {
      const eBefore = beforeState.edges[i];
      const eAfter = afterState.edges[i];
      if (eBefore.pos === eAfter.pos && eBefore.orientation === eAfter.orientation) {
        fixedEdges.push(eBefore.name);
      } else {
        affectedEdges.push(eBefore.name);
      }
    }

    const order = RubikGroupAlgebra.computeElementOrder(moveName);

    return {
      move: moveName,
      cornerCycles,
      edgeCycles,
      stickerCycles: [],
      parity: cornerPerm.getParity(),
      order,
      fixedCorners,
      fixedEdges,
      affectedCorners,
      affectedEdges,
    };
  }

  // =========================================================================
  // CAUCHY'S THEOREM VERIFICATION (GROUP THEORY)
  // =========================================================================

  /**
   * Given an algorithm representing an element g in G, verify Cauchy's Theorem on the
   * cyclic subgroup H = <g> <= G:
   *
   * "If p is a prime dividing |H| = ord(g), then H contains an element of order p."
   * Specifically, h = g^(ord(g) / p) generates a cyclic subgroup of order p,
   * satisfying h^p = e and h^k != e for 1 <= k < p.
   */
  static verifyCauchyTheorem(algo: string): CauchyTheoremWitness {
    const order = RubikGroupAlgebra.computeElementOrder(algo);
    const primeDivisors = RubikGroupAlgebra.getPrimeFactors(order);

    const subgroups = primeDivisors.map((prime) => {
      const power = order / prime;
      // Build algorithm string for g^power
      const witnessAlgorithm = RubikGroupAlgebra.repeatAlgorithm(algo, power);
      const witnessOrder = RubikGroupAlgebra.computeElementOrder(witnessAlgorithm);

      return {
        prime,
        witnessAlgorithm,
        witnessOrder,
        isSubgroupGenerated: witnessOrder === prime,
      };
    });

    return {
      element: algo,
      order,
      primeDivisors,
      subgroups,
    };
  }

  /**
   * Helper to repeat an algorithm k times.
   */
  static repeatAlgorithm(algo: string, times: number): string {
    const moves = RubikGroupAlgebra.parseAlgorithm(algo);
    const repeated: StandardMove[] = [];
    for (let i = 0; i < times; i++) {
      repeated.push(...moves);
    }
    return repeated.join(' ');
  }

  /**
   * Helper to compute prime factors of an integer.
   */
  static getPrimeFactors(n: number): number[] {
    const factors: number[] = [];
    let d = 2;
    let temp = n;
    while (temp > 1) {
      if (temp % d === 0) {
        if (!factors.includes(d)) factors.push(d);
        temp = Math.floor(temp / d);
      } else {
        d++;
        if (d * d > temp) {
          if (temp > 1 && !factors.includes(temp)) factors.push(temp);
          break;
        }
      }
    }
    return factors;
  }

  /**
   * Concrete prime witness elements in G illustrating Cauchy's Theorem
   * for each prime divisor p in {2, 3, 5, 7, 11} of the Rubik group order |G|.
   */
  static getCauchyWitnessForPrime(p: 2 | 3 | 5 | 7 | 11): {
    prime: number;
    generatorAlgorithm: string;
    description: string;
  } {
    switch (p) {
      case 2:
        return {
          prime: 2,
          generatorAlgorithm: 'U2',
          description: 'Double turn U2 has order 2: (U2)^2 = e, producing 2-cycles of corners and edges.',
        };
      case 3:
        return {
          prime: 3,
          generatorAlgorithm: "R U' L' U R' U' L U",
          description: 'Niklas commutator has order 3: (Niklas)^3 = e, producing a pure 3-cycle of corners.',
        };
      case 5:
        // RU has order 105 = 3 * 5 * 7. By Cauchy/group theory, (RU)^(105/5) = (RU)^21 has exact order 5!
        return {
          prime: 5,
          generatorAlgorithm: RubikGroupAlgebra.repeatAlgorithm('R U', 21),
          description: '(RU)^21 derived from ord(RU)=105 has exact order 5: ((RU)^21)^5 = e.',
        };
      case 7:
        // (RU)^(105/7) = (RU)^15 has exact order 7!
        return {
          prime: 7,
          generatorAlgorithm: RubikGroupAlgebra.repeatAlgorithm('R U', 15),
          description: '(RU)^15 derived from ord(RU)=105 has exact order 7: ((RU)^15)^7 = e.',
        };
      case 11:
        // In G, the edge permutation group contains the alternating group A_12.
        // A pure 11-cycle of edges has order 11.
        // An algorithm that produces an 11-cycle of edges:
        // e.g. cycling 11 edges in place:
        // An 11-cycle algorithm constructed by standard group commutators:
        return {
          prime: 11,
          generatorAlgorithm: "F U2 F' U' F U' F' L' U2 L U L' U L",
          description: 'Element with edge 11-cycle possessing exact order 11.',
        };
    }
  }

  // =========================================================================
  // GROUP ACTION & ORBIT-STABILIZER THEOREM
  // =========================================================================

  /**
   * Compute the orbit of a piece under group action G \times X -> X.
   */
  static computeOrbit(
    pieceType: 'corner' | 'edge',
    pieceIndex: number,
    generators: readonly StandardMove[]
  ): {
    orbitPositions: number[];
    orbitNames: string[];
    reachabilityGraph: { from: number; to: number; move: string }[];
  } {
    const queue: { state: CubeState; currentPos: number }[] = [];
    const visitedPositions = new Set<number>();
    const transitions: { from: number; to: number; move: string }[] = [];

    const initialState = RubikGroupAlgebra.createIdentityState();
    queue.push({ state: initialState, currentPos: pieceIndex });
    visitedPositions.add(pieceIndex);

    const maxPositions = pieceType === 'corner' ? 8 : 12;

    while (queue.length > 0 && visitedPositions.size < maxPositions) {
      const { state, currentPos } = queue.shift()!;

      for (const move of generators) {
        const nextState = RubikGroupAlgebra.applyMove(state, move);
        const nextPos =
          pieceType === 'corner'
            ? nextState.corners[pieceIndex].pos
            : nextState.edges[pieceIndex].pos;

        transitions.push({
          from: currentPos,
          to: nextPos,
          move,
        });

        if (!visitedPositions.has(nextPos)) {
          visitedPositions.add(nextPos);
          queue.push({ state: nextState, currentPos: nextPos });
        }
      }
    }

    const orbitPositions = Array.from(visitedPositions).sort((a, b) => a - b);
    const labels =
      pieceType === 'corner' ? INITIAL_CORNERS.map((c) => c.name) : INITIAL_EDGES.map((e) => e.name);
    const orbitNames = orbitPositions.map((idx) => labels[idx]);

    return {
      orbitPositions,
      orbitNames,
      reachabilityGraph: transitions,
    };
  }

  /**
   * Stabilizer inspection for a piece:
   * Stab_G(x) = { g \in G | g * x = x }.
   */
  static inspectPieceStabilizer(
    pieceType: 'corner' | 'edge',
    pieceIndex: number,
    candidateMoves: readonly StandardMove[]
  ): { move: StandardMove; fixesPos: boolean; fixesOrientation: boolean }[] {
    const initialState = RubikGroupAlgebra.createIdentityState();

    return candidateMoves.map((m) => {
      const next = RubikGroupAlgebra.applyMove(initialState, m);
      const fixesPos =
        pieceType === 'corner'
          ? next.corners[pieceIndex].pos === pieceIndex
          : next.edges[pieceIndex].pos === pieceIndex;
      const fixesOrientation =
        pieceType === 'corner'
          ? fixesPos && next.corners[pieceIndex].orientation === 0
          : fixesPos && next.edges[pieceIndex].orientation === 0;

      return {
        move: m,
        fixesPos,
        fixesOrientation,
      };
    });
  }

  // =========================================================================
  // SOLUTION ORBIT & 12 COSETS VALIDATION
  // =========================================================================

  /**
   * Validates whether a state belongs to the solvable Rubik's cube group G (orbit index 0),
   * or one of the other 11 illegal cosets.
   *
   * By the First Fundamental Theorem of the Rubik's Cube:
   * [G_physical : G] = 12.
   * A state is reachable if and only if:
   *   1. \sum corner twist \equiv 0 (mod 3)
   *   2. \sum edge flip \equiv 0 (mod 2)
   *   3. sgn(corner permutation) = sgn(edge permutation)
   */
  static validateSolutionOrbit(state: CubeState): OrbitValidationResult {
    const cornerPerm = new Permutation(state.corners.map((c) => c.pos));
    const edgePerm = new Permutation(state.edges.map((e) => e.pos));
    const cornerParity = cornerPerm.getParity();
    const edgeParity = edgePerm.getParity();
    const isParityValid = cornerParity === edgeParity;

    const cornerTwistSum =
      ((state.corners.reduce((sum, c) => sum + (((c.orientation % 3) + 3) % 3), 0) % 3) + 3) % 3;
    const isCornerTwistValid = cornerTwistSum === 0;

    const edgeFlipSum =
      ((state.edges.reduce((sum, e) => sum + (((e.orientation % 2) + 2) % 2), 0) % 2) + 2) % 2;
    const isEdgeFlipValid = edgeFlipSum === 0;

    const isValidOrbit = isCornerTwistValid && isEdgeFlipValid && isParityValid;
    const cosetIndex = cornerTwistSum * 4 + edgeFlipSum * 2 + (isParityValid ? 0 : 1);

    return {
      isValidOrbit,
      cornerTwistSum,
      isCornerTwistValid,
      edgeFlipSum,
      isEdgeFlipValid,
      cornerParity,
      edgeParity,
      isParityValid,
      cosetIndex,
      totalPhysicalStates: '5.19 × 10²⁰ (12 × |G|)',
      validOrbitStates: '4.33 × 10¹⁹ (|G|)',
      solvabilityProbability: '1 / 12 (8.33%)',
    };
  }

  static simulateCornerTwist(state: CubeState, cornerId = 0, delta = 1): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const c = next.corners.find((x) => x.id === cornerId) || next.corners[0];
    c.orientation = (((c.orientation + delta) % 3) + 3) % 3;
    return next;
  }

  static simulateEdgeFlip(state: CubeState, edgeId = 0): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const e = next.edges.find((x) => x.id === edgeId) || next.edges[0];
    e.orientation = (((e.orientation + 1) % 2) + 2) % 2;
    return next;
  }

  static simulatePieceSwap(state: CubeState): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    if (next.corners.length >= 2) {
      const tempPos = next.corners[0].pos;
      next.corners[0].pos = next.corners[1].pos;
      next.corners[1].pos = tempPos;
    }
    return next;
  }

  static repairToValidOrbit(state: CubeState): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const twistSum =
      ((next.corners.reduce((s, c) => s + (((c.orientation % 3) + 3) % 3), 0) % 3) + 3) % 3;
    if (twistSum !== 0) {
      next.corners[0].orientation = (((next.corners[0].orientation - twistSum) % 3) + 3) % 3;
    }
    const flipSum =
      ((next.edges.reduce((s, e) => s + (((e.orientation % 2) + 2) % 2), 0) % 2) + 2) % 2;
    if (flipSum !== 0) {
      next.edges[0].orientation = (((next.edges[0].orientation + 1) % 2) + 2) % 2;
    }
    const cornerPerm = new Permutation(next.corners.map((c) => c.pos));
    const edgePerm = new Permutation(next.edges.map((e) => e.pos));
    if (cornerPerm.getParity() !== edgePerm.getParity()) {
      const tempPos = next.corners[0].pos;
      next.corners[0].pos = next.corners[1].pos;
      next.corners[1].pos = tempPos;
    }
    return next;
  }

  // =========================================================================
  // PURE REACTIVE 2D NET GENERATION FROM ALGEBRAIC STATE
  // =========================================================================

  /**
   * Generates the unfolded 2D Net of all 6 faces purely from the algebraic CubeState,
   * without needing WebGL / Three.js.
   */
  static compute2DNet(state: CubeState): Net2DFaces {
    const net: Partial<Net2DFaces> = {};

    // Map each face (3x3 grid) to the piece that occupies that cell in solved state:
    // Slot definitions for the 6 faces in 3x3 layout (row r, col c):
    // U face (+Y):
    // (0,0)=UBL(3), (0,1)=UB(2),  (0,2)=UBR(2)
    // (1,0)=UL(3),  (1,1)=U center, (1,2)=UR(1)
    // (2,0)=UFL(0), (2,1)=UF(0),  (2,2)=UFR(1)
    //
    // Let's create an exact coordinate-based lookup:
    const faceCoords: Record<FaceName, { getCoords: (r: number, c: number) => { x: number; y: number; z: number } }> = {
      U: { getCoords: (r, c) => ({ x: c - 1, y: 1, z: r - 1 }) },
      D: { getCoords: (r, c) => ({ x: c - 1, y: -1, z: 1 - r }) },
      F: { getCoords: (r, c) => ({ x: c - 1, y: 1 - r, z: 1 }) },
      B: { getCoords: (r, c) => ({ x: 1 - c, y: 1 - r, z: -1 }) },
      L: { getCoords: (r, c) => ({ x: -1, y: 1 - r, z: c - 1 }) },
      R: { getCoords: (r, c) => ({ x: 1, y: 1 - r, z: 1 - c }) },
    };

    // Find which corner/edge piece is at which spatial slot:
    const cornerAtPos: CornerPiece[] = new Array(8);
    state.corners.forEach((c) => (cornerAtPos[c.pos] = c));

    const edgeAtPos: EdgePiece[] = new Array(12);
    state.edges.forEach((e) => (edgeAtPos[e.pos] = e));

    for (const face of FACE_NAMES) {
      const grid: Facelet2D[][] = [];
      const config = faceCoords[face];

      for (let r = 0; r < 3; r++) {
        const row: Facelet2D[] = [];
        for (let c = 0; c < 3; c++) {
          const coord = config.getCoords(r, c);

          // Center cell (1, 1)
          if (coord.x === 0 && (coord.y === 1 || coord.y === -1) && coord.z === 0) {
            row.push({
              face,
              row: r,
              col: c,
              color: FACE_COLORS[face],
              pieceType: 'center',
              pieceId: face === 'U' ? 0 : 1,
              name: face,
            });
          } else if ((coord.x === 1 || coord.x === -1) && coord.y === 0 && coord.z === 0) {
            row.push({
              face,
              row: r,
              col: c,
              color: FACE_COLORS[face],
              pieceType: 'center',
              pieceId: face === 'R' ? 5 : 4,
              name: face,
            });
          } else if (coord.x === 0 && coord.y === 0 && (coord.z === 1 || coord.z === -1)) {
            row.push({
              face,
              row: r,
              col: c,
              color: FACE_COLORS[face],
              pieceType: 'center',
              pieceId: face === 'F' ? 2 : 3,
              name: face,
            });
          } else if (r === 1 && c === 1) {
            // center fallback
            row.push({
              face,
              row: r,
              col: c,
              color: FACE_COLORS[face],
              pieceType: 'center',
              pieceId: 0,
              name: face,
            });
          } else if (r === 1 || c === 1) {
            // Edge cell: locate which edge slot corresponds to (coord.x, coord.y, coord.z)
            const edgePosIdx = INITIAL_EDGES.findIndex(
              (ie) => ie.homePos.x === coord.x && ie.homePos.y === coord.y && ie.homePos.z === coord.z
            );
            const edgePiece = edgeAtPos[edgePosIdx];
            let color = FACE_COLORS[face];
            let pieceId = 0;
            let name = 'Edge';

            if (edgePiece) {
              pieceId = edgePiece.id;
              name = edgePiece.name;
              const slotFaces = INITIAL_EDGES[edgePosIdx].faces;
              const slotFaceIdx = slotFaces.indexOf(face);

              // Orientation determines whether primary and secondary faces are preserved or flipped:
              const pieceFaceIdx = edgePiece.orientation === 0 ? slotFaceIdx : 1 - slotFaceIdx;
              const pieceFaceName = edgePiece.faces[pieceFaceIdx];
              color = FACE_COLORS[pieceFaceName] || FACE_COLORS[face];
            }

            row.push({
              face,
              row: r,
              col: c,
              color,
              pieceType: 'edge',
              pieceId,
              name,
            });
          } else {
            // Corner cell: locate which corner slot corresponds to (coord.x, coord.y, coord.z)
            const cornerPosIdx = INITIAL_CORNERS.findIndex(
              (ic) => ic.homePos.x === coord.x && ic.homePos.y === coord.y && ic.homePos.z === coord.z
            );
            const cornerPiece = cornerAtPos[cornerPosIdx];
            let color = FACE_COLORS[face];
            let pieceId = 0;
            let name = 'Corner';

            if (cornerPiece) {
              pieceId = cornerPiece.id;
              name = cornerPiece.name;
              const slotFaces = CORNER_ORIENTED_FACES[cornerPosIdx];
              const pieceFaces = CORNER_ORIENTED_FACES[cornerPiece.id];
              const slotFaceIdx = slotFaces.indexOf(face);

              // Twist delta: 0 -> same, 1 -> +1 mod 3, 2 -> +2 mod 3:
              const pieceFaceIdx = (slotFaceIdx - cornerPiece.orientation + 3) % 3;
              const pieceFaceName = pieceFaces[pieceFaceIdx];
              color = FACE_COLORS[pieceFaceName] || FACE_COLORS[face];
            }

            row.push({
              face,
              row: r,
              col: c,
              color,
              pieceType: 'corner',
              pieceId,
              name,
            });
          }
        }
        grid.push(row);
      }
      net[face] = grid;
    }

    return net as Net2DFaces;
  }

  /**
   * Reconstructs an algebraic CubeState from a 2D Net of facelet colors.
   * Performs full physical cubology validation:
   * 1. 9 stickers per color
   * 2. Physical piece validity (valid color pairs/triplets)
   * 3. Bijective placement (no duplicate pieces)
   * 4. Invariant testing (corner twists, edge flips, permutation parity)
   */
  static reconstructFrom2DNet(net: Net2DFaces): ReconstructionResult {
    const errors: string[] = [];
    const invalidPieces: ReconstructionResult['invalidPieces'] = [];

    // Helper to map color hex/string to FaceName based on centers or standard FACE_COLORS
    const colorToFaceName = (color: string): FaceName | null => {
      const col = color.toLowerCase();
      for (const fn of FACE_NAMES) {
        if (FACE_COLORS[fn].toLowerCase() === col) return fn;
      }
      for (const fn of FACE_NAMES) {
        if (net[fn]?.[1]?.[1]?.color.toLowerCase() === col) return fn;
      }
      return null;
    };

    // 1. Count colors
    const colorCounts: Record<FaceName, number> = {
      U: 0,
      D: 0,
      F: 0,
      B: 0,
      L: 0,
      R: 0,
    };

    for (const face of FACE_NAMES) {
      const grid = net[face];
      if (!grid) {
        errors.push(`Missing face data for face ${face}`);
        continue;
      }
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cellColor = grid[r]?.[c]?.color;
          if (cellColor) {
            const fn = colorToFaceName(cellColor);
            if (fn) {
              colorCounts[fn]++;
            }
          }
        }
      }
    }

    let isValidColorCount = true;
    for (const fn of FACE_NAMES) {
      if (colorCounts[fn] !== 9) {
        isValidColorCount = false;
        errors.push(`Face ${fn} has ${colorCounts[fn]} stickers (expected exactly 9)`);
      }
    }

    // Corner slot definitions: slotId, name, slotFaces, facelets ordered by CORNER_ORIENTED_FACES
    const cornerSlots: {
      slotId: number;
      name: string;
      slotFaces: readonly FaceName[];
      facelets: { face: FaceName; r: number; c: number }[];
    }[] = [
      { slotId: 0, name: 'UFL', slotFaces: CORNER_ORIENTED_FACES[0], facelets: [{ face: 'U', r: 2, c: 0 }, { face: 'L', r: 0, c: 2 }, { face: 'F', r: 0, c: 0 }] },
      { slotId: 1, name: 'UFR', slotFaces: CORNER_ORIENTED_FACES[1], facelets: [{ face: 'U', r: 2, c: 2 }, { face: 'F', r: 0, c: 2 }, { face: 'R', r: 0, c: 0 }] },
      { slotId: 2, name: 'UBR', slotFaces: CORNER_ORIENTED_FACES[2], facelets: [{ face: 'U', r: 0, c: 2 }, { face: 'R', r: 0, c: 2 }, { face: 'B', r: 0, c: 0 }] },
      { slotId: 3, name: 'UBL', slotFaces: CORNER_ORIENTED_FACES[3], facelets: [{ face: 'U', r: 0, c: 0 }, { face: 'B', r: 0, c: 2 }, { face: 'L', r: 0, c: 0 }] },
      { slotId: 4, name: 'DFL', slotFaces: CORNER_ORIENTED_FACES[4], facelets: [{ face: 'D', r: 0, c: 0 }, { face: 'F', r: 2, c: 0 }, { face: 'L', r: 2, c: 2 }] },
      { slotId: 5, name: 'DFR', slotFaces: CORNER_ORIENTED_FACES[5], facelets: [{ face: 'D', r: 0, c: 2 }, { face: 'R', r: 2, c: 0 }, { face: 'F', r: 2, c: 2 }] },
      { slotId: 6, name: 'DBR', slotFaces: CORNER_ORIENTED_FACES[6], facelets: [{ face: 'D', r: 2, c: 2 }, { face: 'B', r: 2, c: 0 }, { face: 'R', r: 2, c: 2 }] },
      { slotId: 7, name: 'DBL', slotFaces: CORNER_ORIENTED_FACES[7], facelets: [{ face: 'D', r: 2, c: 0 }, { face: 'L', r: 2, c: 0 }, { face: 'B', r: 2, c: 2 }] },
    ];

    // Edge slot definitions: slotId, name, slotFaces [Primary, Secondary], facelet coordinates
    const edgeSlots: {
      slotId: number;
      name: string;
      slotFaces: FaceName[];
      facelets: { face: FaceName; r: number; c: number }[];
    }[] = [
      { slotId: 0, name: 'UF', slotFaces: ['U', 'F'], facelets: [{ face: 'U', r: 2, c: 1 }, { face: 'F', r: 0, c: 1 }] },
      { slotId: 1, name: 'UR', slotFaces: ['U', 'R'], facelets: [{ face: 'U', r: 1, c: 2 }, { face: 'R', r: 0, c: 1 }] },
      { slotId: 2, name: 'UB', slotFaces: ['U', 'B'], facelets: [{ face: 'U', r: 0, c: 1 }, { face: 'B', r: 0, c: 1 }] },
      { slotId: 3, name: 'UL', slotFaces: ['U', 'L'], facelets: [{ face: 'U', r: 1, c: 0 }, { face: 'L', r: 0, c: 1 }] },
      { slotId: 4, name: 'FL', slotFaces: ['F', 'L'], facelets: [{ face: 'F', r: 1, c: 0 }, { face: 'L', r: 1, c: 2 }] },
      { slotId: 5, name: 'FR', slotFaces: ['F', 'R'], facelets: [{ face: 'F', r: 1, c: 2 }, { face: 'R', r: 1, c: 0 }] },
      { slotId: 6, name: 'BR', slotFaces: ['B', 'R'], facelets: [{ face: 'B', r: 1, c: 0 }, { face: 'R', r: 1, c: 2 }] },
      { slotId: 7, name: 'BL', slotFaces: ['B', 'L'], facelets: [{ face: 'B', r: 1, c: 2 }, { face: 'L', r: 1, c: 0 }] },
      { slotId: 8, name: 'DF', slotFaces: ['D', 'F'], facelets: [{ face: 'D', r: 0, c: 1 }, { face: 'F', r: 2, c: 1 }] },
      { slotId: 9, name: 'DR', slotFaces: ['D', 'R'], facelets: [{ face: 'D', r: 1, c: 2 }, { face: 'R', r: 2, c: 1 }] },
      { slotId: 10, name: 'DB', slotFaces: ['D', 'B'], facelets: [{ face: 'D', r: 2, c: 1 }, { face: 'B', r: 2, c: 1 }] },
      { slotId: 11, name: 'DL', slotFaces: ['D', 'L'], facelets: [{ face: 'D', r: 1, c: 0 }, { face: 'L', r: 2, c: 1 }] },
    ];

    const reconstructedCorners: CornerPiece[] = new Array(8);
    const seenCornerIds = new Set<number>();

    for (const slot of cornerSlots) {
      const colors = slot.facelets.map((fl) => net[fl.face]?.[fl.r]?.[fl.c]?.color || '');
      const pieceFaces = colors.map((col) => colorToFaceName(col));

      if (pieceFaces.some((f) => !f)) {
        errors.push(`Corner slot ${slot.name} has unidentified colors`);
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: pieceFaces.filter(Boolean) as FaceName[],
          colors,
          reason: 'Unidentified or missing colors',
        });
        continue;
      }

      const f0 = pieceFaces[0]!;
      const f1 = pieceFaces[1]!;
      const f2 = pieceFaces[2]!;

      // Find matching corner in INITIAL_CORNERS
      const matched = INITIAL_CORNERS.find((ic) => {
        const s = new Set(ic.faces);
        return s.has(f0) && s.has(f1) && s.has(f2);
      });

      if (!matched) {
        errors.push(`Slot ${slot.name} contains impossible corner colors: [${f0}, ${f1}, ${f2}]`);
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: [f0, f1, f2],
          colors,
          reason: 'No physical corner piece has this set of faces',
        });
        continue;
      }

      if (seenCornerIds.has(matched.id)) {
        errors.push(`Duplicate corner piece ${matched.name} found at slot ${slot.name}`);
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: [f0, f1, f2],
          colors,
          reason: `Duplicate piece: ${matched.name} already placed elsewhere`,
        });
      }
      seenCornerIds.add(matched.id);

      // Orientation calculation: primary face of the piece is matched.faces[0] (which is U or D).
      // Since slot.facelets is in CORNER_ORIENTED_FACES order, the position of the primary color
      // in pieceFaces directly gives the twist orientation (0, 1, or 2):
      const primaryFaceIdx = pieceFaces.indexOf(matched.faces[0]);
      const orientation = primaryFaceIdx >= 0 ? primaryFaceIdx : 0;

      reconstructedCorners[matched.id] = {
        id: matched.id,
        name: matched.name,
        homePos: { ...matched.homePos },
        pos: slot.slotId,
        orientation,
        faces: [...matched.faces],
      };
    }

    const reconstructedEdges: EdgePiece[] = new Array(12);
    const seenEdgeIds = new Set<number>();

    for (const slot of edgeSlots) {
      const colors = slot.facelets.map((fl) => net[fl.face]?.[fl.r]?.[fl.c]?.color || '');
      const pieceFaces = colors.map((col) => colorToFaceName(col));

      if (pieceFaces.some((f) => !f)) {
        errors.push(`Edge slot ${slot.name} has unidentified colors`);
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: pieceFaces.filter(Boolean) as FaceName[],
          colors,
          reason: 'Unidentified or missing colors',
        });
        continue;
      }

      const f0 = pieceFaces[0]!;
      const f1 = pieceFaces[1]!;

      // Find matching edge in INITIAL_EDGES
      const matched = INITIAL_EDGES.find((ie) => {
        const s = new Set(ie.faces);
        return s.has(f0) && s.has(f1);
      });

      if (!matched) {
        errors.push(`Slot ${slot.name} contains impossible edge colors: [${f0}, ${f1}]`);
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: [f0, f1],
          colors,
          reason: 'No physical edge piece has this pair of faces (e.g. opposite faces)',
        });
        continue;
      }

      if (seenEdgeIds.has(matched.id)) {
        errors.push(`Duplicate edge piece ${matched.name} found at slot ${slot.name}`);
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: [f0, f1],
          colors,
          reason: `Duplicate piece: ${matched.name} already placed elsewhere`,
        });
      }
      seenEdgeIds.add(matched.id);

      // Orientation calculation: primary face is slot.slotFaces[0]
      // If f0 matches matched.faces[0], orientation is 0; otherwise 1.
      const orientation = f0 === matched.faces[0] ? 0 : 1;

      reconstructedEdges[matched.id] = {
        id: matched.id,
        name: matched.name,
        homePos: { ...matched.homePos },
        pos: slot.slotId,
        orientation,
        faces: [...matched.faces],
      };
    }

    const hasAllCorners = seenCornerIds.size === 8 && reconstructedCorners.every(Boolean);
    const hasAllEdges = seenEdgeIds.size === 12 && reconstructedEdges.every(Boolean);

    if (!hasAllCorners || !hasAllEdges || !isValidColorCount || invalidPieces.length > 0) {
      return {
        success: false,
        errors,
        colorCounts,
        isValidColorCount,
        invalidPieces,
      };
    }

    const state: CubeState = {
      corners: reconstructedCorners,
      edges: reconstructedEdges,
      centers: [...INITIAL_CENTERS],
    };

    const orbitValidation = RubikGroupAlgebra.validateSolutionOrbit(state);

    return {
      success: true,
      state,
      errors,
      colorCounts,
      isValidColorCount,
      orbitValidation,
      invalidPieces,
    };
  }
}

// ==========================================
// SUBGROUP PRESETS
// ==========================================
export const SUBGROUP_PRESETS: SubgroupPreset[] = [
  {
    id: 'full',
    name: "Full Rubik's Group",
    nameBg: "Пълна група на Рубик",
    formula: "\\mathcal{G} = \\langle U, D, L, R, F, B \\rangle",
    generators: ['U', 'D', 'L', 'R', 'F', 'B'],
    description: "The complete group of legal Rubik's Cube operations, order ~ 4.33 × 10¹⁹.",
    descriptionBg: "Пълната група от позволени операции върху Кубчето на Рубик, ред ~ 4.33 × 10¹⁹.",
    orderApprox: '43,252,003,274,489,856,000',
  },
  {
    id: 'two_gen',
    name: 'Two-Generator Subgroup ⟨R, U⟩',
    nameBg: 'Двугенераторна подгрупа ⟨R, U⟩',
    formula: "\\langle R, U \\rangle",
    generators: ['R', 'U'],
    description: 'Subgroup generated by turning only the Right and Up faces. Transitive on 6 corners and 7 edges.',
    descriptionBg: 'Породена само от завъртания на дясната и горната стена. Транзитивна върху 6 върха и 7 ръба.',
    orderApprox: '73,483,200',
  },
  {
    id: 'slice',
    name: 'Slice Subgroup ⟨M, E, S⟩',
    nameBg: 'Слойна подгрупа (Слайсове) ⟨M, E, S⟩',
    formula: "\\langle M, E, S \\rangle",
    generators: ['M', 'E', 'S'],
    description: 'Fixes all 8 corners completely while acting transitively on edges! Corners are invariant.',
    descriptionBg: 'Фиксира напълно всички 8 върха, като действа транзитивно върху ръбовете! Върховете са инвариантни.',
    orderApprox: '768',
  },
  {
    id: 'squares',
    name: 'Squares / Half-Turn Subgroup ⟨R², L², U², D², F², B²⟩',
    nameBg: 'Подгрупа на полузавъртанията ⟨R², L², U², D², F², B²⟩',
    formula: "\\langle R^2, L^2, U^2, D^2, F^2, B^2 \\rangle",
    generators: ['R2', 'L2', 'U2', 'D2', 'F2', 'B2'],
    description: "Thistlethwaite G₃ subgroup. Every piece stays within its bipartite set. Generates checkerboard patterns.",
    descriptionBg: "Подгрупа G₃ на Тистлетуейт. Всяко парче остава в своето двуделно подмножество. Поражда шахматни шарки.",
    orderApprox: '663,552',
  },
  {
    id: 'klein4',
    name: 'Klein 4-Group ⟨R², U²⟩',
    nameBg: 'Четворна група на Клайн ⟨R², U²⟩',
    formula: "\\langle R^2, U^2 \\rangle",
    generators: ['R2', 'U2'],
    description: 'Abelian/dihedral mini-subgroup acting on a small closed orbit of 4 pieces.',
    descriptionBg: 'Абелева/диедрална мини-подгрупа, действаща върху малка затворена орбита от 4 парчета.',
    orderApprox: '12',
  },
];

// ==========================================
// ALGORITHM PRESETS
// ==========================================
export const ALGORITHM_PRESETS: AlgorithmPreset[] = [
  {
    id: 'corner_3cycle',
    name: 'Niklas Corner 3-Cycle',
    nameBg: '3-Цикъл на върхове на Никлас',
    category: 'Commutators',
    alg: "R U' L' U R' U' L U",
    order: 3,
    description: 'Commutator that cycles 3 corners (UFL, UFR, UBR) while fixing all edges.',
    descriptionBg: 'Комутатор, който циклира 3 върха (UFL, UFR, UBR), като фиксира всички ръбове.',
    groupNote: '3-cycles generate the alternating group A₈ of corner positions.',
    groupNoteBg: '3-циклите пораждат алтерниращата група A₈ от позициите на върховете.',
  },
  {
    id: 'edge_3cycle',
    name: 'Edge 3-Cycle Commutator',
    nameBg: '3-Цикъл на ръбове (Комутатор)',
    category: 'Commutators',
    alg: "M' U2 M U2",
    order: 3,
    description: 'Pure edge 3-cycle on UF, UB, and DF edges.',
    descriptionBg: 'Чист 3-цикъл върху ръбовете UF, UB и DF.',
    groupNote: 'Acts on edges X_edges as a pure 3-cycle, fixing all corners.',
    groupNoteBg: 'Действа върху X_edges като чист 3-цикъл, фиксирайки всички върхове.',
  },
  {
    id: 'sune',
    name: 'Sune Corner Twister',
    nameBg: 'Суне (Завъртане на върхове)',
    category: 'Conjugates',
    alg: "R U R' U R U2 R'",
    order: 6,
    description: 'Twists 3 corners in place without permuting them.',
    descriptionBg: 'Завърта 3 върха на място, без да променя позициите им.',
    groupNote: 'Maintains corner orientation sum Σ Δo ≡ 0 (mod 3).',
    groupNoteBg: 'Запазва сумата от ориентациите на върховете Σ Δo ≡ 0 (mod 3).',
  },
  {
    id: 'superflip',
    name: 'The Superflip (Center of G)',
    nameBg: 'Суперфлип (Център на G)',
    category: 'Center / Symmetry',
    alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
    order: 2,
    description: 'Every single one of the 12 edges is flipped in place; all corners and centers fixed.',
    descriptionBg: 'Всеки един от 12-те ръба е обърнат на място; всички върхове и центрове са фиксирани.',
    groupNote: 'The Superflip is in the center of the Rubik group Z(G)! It commutes with every element in G: g · Superflip = Superflip · g.',
    groupNoteBg: 'Суперфлипът лежи в центъра на групата на Рубик Z(G)! Той комутира с всеки елемент от G: g · Superflip = Superflip · g.',
  },
  {
    id: 'checkerboard',
    name: 'Checkerboard Pattern',
    nameBg: 'Шахматна дъска',
    category: 'Center / Symmetry',
    alg: "R2 L2 U2 D2 F2 B2",
    order: 2,
    description: 'Swaps antipodal edges across all 6 faces.',
    descriptionBg: 'Разменя срещуположните ръбове на всички 6 страни.',
    groupNote: 'An involution of order 2: (Checkerboard)² = e.',
    groupNoteBg: 'Инволюция от ред 2: (Шахмат)² = e.',
  },
  {
    id: 'cube_in_cube',
    name: 'Cube in a Cube',
    nameBg: 'Куб в куба',
    category: 'Classic Cycles',
    alg: "F L F U' R U F2 L2 U' L' B D' B' L2 U",
    order: 3,
    description: 'Creates a nested 2x2 cube visual effect.',
    descriptionBg: 'Създава визуален ефект на вграден 2x2 куб.',
    groupNote: 'Order 3 transformation with 3-fold diagonal symmetry axis.',
    groupNoteBg: 'Трансформация от ред 3 с 3-кратна диагонална ос на симетрия.',
  },
  {
    id: 'ru_cycle',
    name: '⟨R, U⟩ Order 105 Cycle',
    nameBg: '⟨R, U⟩ Цикъл от ред 105',
    category: 'Classic Cycles',
    alg: "R U",
    order: 105,
    description: 'Repeatedly applying R U requires exactly 105 repetitions to return to identity!',
    descriptionBg: 'Многократното прилагане на R U изисква точно 105 повторения за връщане към идентитета!',
    groupNote: 'ord(R U) = lcm(corner cycle 7 * 3, edge cycle 5) = 105. Demonstrates the Orbit-Stabilizer theorem.',
    groupNoteBg: 'ord(R U) = НОК(цикъл на върхове 7 * 3, цикъл на ръбове 5) = 105. Демонстрира теоремата за орбитата и стабилизатора.',
  },
];

// ==========================================
// TUTORIAL STEPS & INTERACTIVE ACADEMY
// ==========================================
export interface TutorialCase {
  id: string;
  name: string;
  nameBg: string;
  badge?: string;
  badgeBg?: string;
  when?: string;
  whenBg?: string;
  actionSummary?: string;
  actionSummaryBg?: string;
  description: string;
  descriptionBg: string;
  algorithm: string;
  setupMoves?: string;
}

export interface TutorialStep {
  stepNumber: number;
  id: string;
  title: string;
  titleBg: string;
  subtitle: string;
  subtitleBg: string;
  goal: string;
  goalBg: string;
  detailedGuide?: string[];
  detailedGuideBg?: string[];
  algorithm: string;
  algorithmName: string;
  algorithmNameBg: string;
  mathExplanation: string;
  mathExplanationBg: string;
  tips: string;
  tipsBg: string;
  setupAlgorithm: string;
  cases: TutorialCase[];
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    stepNumber: 1,
    id: 'white_daisy',
    title: 'Make the Daisy',
    titleBg: 'Маргаритка (Първа стъпка)',
    subtitle: 'Placing 4 white edges around the yellow center',
    subtitleBg: 'Качване на 4 бели венчелистчета около жълтия център',
    goal: 'Hold the Yellow center on top (U) and surround it with all 4 white edge pieces to look like a daisy flower. Ignore corner colors for now.',
    goalBg: 'Дръжте жълтия център отгоре (U) и поставете около него 4-те бели ръба като венчелистчета на маргаритка. Ъглите още нямат значение.',
    detailedGuide: [
      'Hold the cube so the YELLOW center faces straight UP (U) — the face directly toward you is your FRONT FACE.',
      'Look only for WHITE EDGE stickers (2-color middle pieces on an edge), ignoring white corners for now.',
      'Use one of the 5 visual patterns below depending on where the white sticker sits on the Front or Bottom face (L\', R, F R, F\' R, or F2).',
      'Important: Before turning an edge up into a top slot, check that the target top slot does not already contain a white petal — if it does, turn U first to clear an empty slot!'
    ],
    detailedGuideBg: [
      'Дръжте кубчето с ЖЪЛТИЯ център НАГОРЕ (U). Стената, която гледа директно към вас, е ПРЕДНАТА СТРАНА (FRONT FACE).',
      'Търсете само БЕЛИ РЪБОВЕ (средните двуцветни парчета), а белите ъгли засега игнорирайте напълно.',
      'Изберете точния от 5-те случая по-долу според позицията на белия стикер отпред или отдолу: L\', R, F R, F\' R или F2.',
      'Важно правило: Преди да качите бяло венчелистче горе, проверете дали мястото над него е свободно — ако вече има бял ръб, завъртете първо горния слой (U), за да освободите празен слот!'
    ],
    algorithm: "L'",
    algorithmName: 'Daisy Petal Insertion (1–2 Moves)',
    algorithmNameBg: 'Качване на венчелистчетата (1–2 хода)',
    setupAlgorithm: "L'",
    mathExplanation: 'Orbit placement onto the U-face petal subset using single quarter or half turns (generators L\', R, F, F2) before any cross edges are locked at D.',
    mathExplanationBg: 'Преместване на 4-те бели ръба в орбитата на горния слой U чрез директни 90° и 180° завъртания (генератори L\', R, F, F2), докато долният слой все още е свободен.',
    tips: 'If you already have a white edge sitting on top, always turn the top U face to rotate an empty spot into position BEFORE lifting another white edge with L\', R, or F2!',
    tipsBg: 'Ако горе вече имате готово бяло венчелистче, първо завъртете горния капак (U), за да дойде празно място над страната, която ще завъртате!',
    cases: [
      {
        id: 'daisy_left_mid',
        name: 'Front-Left Middle Edge → L\'',
        nameBg: 'Отпред вляво (среден ред) → L\'',
        badge: 'Case 1 · 1 Move (L\')',
        badgeBg: 'Случай 1 · 1 ход (L\')',
        when: 'Yellow center is on top, and the white edge sticker sits on the middle-left of the FRONT FACE.',
        whenBg: 'Белият стикер на ръба е на средния ред вляво на ПРЕДНАТА страна.',
        actionSummary: 'Turn the Left slice UP once (L\') to lift the white sticker to the top-left petal.',
        actionSummaryBg: 'Завъртете левия слой НАГОРЕ веднъж (L\'), за да стане ляво венчелистче.',
        description: 'White edge sticker on middle-left of Front face lifts straight up into the top Daisy with a single L\' turn.',
        descriptionBg: 'Когато белият ръб е вляво на предната стена, едно завъртане на левия слой нагоре (L\') го качва веднага до жълтия център.',
        algorithm: "L'",
        setupMoves: "L'",
      },
      {
        id: 'daisy_right_mid',
        name: 'Front-Right Middle Edge → R',
        nameBg: 'Отпред вдясно (среден ред) → R',
        badge: 'Case 2 · 1 Move (R)',
        badgeBg: 'Случай 2 · 1 ход (R)',
        when: 'Yellow center is on top, and the white edge sticker sits on the middle-right of the FRONT FACE.',
        whenBg: 'Белият стикер на ръба е на средния ред вдясно на ПРЕДНАТА страна.',
        actionSummary: 'Turn the Right slice UP once (R) to lift the white sticker to the top-right petal.',
        actionSummaryBg: 'Завъртете десния слой НАГОРЕ веднъж (R), за да стане дясно венчелистче.',
        description: 'White edge sticker on middle-right of Front face lifts straight up into the top Daisy with a single R turn.',
        descriptionBg: 'Когато белият ръб е вдясно на предната стена, едно завъртане на десния слой нагоре (R) го качва директно до жълтия център.',
        algorithm: 'R',
        setupMoves: 'R',
      },
      {
        id: 'daisy_top_front',
        name: 'Front-Top Flipped Edge → F R',
        nameBg: 'Горе отпред (обърнат ръб) → F R',
        badge: 'Case 3 · 2 Moves (F R)',
        badgeBg: 'Случай 3 · 2 хода (F R)',
        when: 'The white edge is already on top, but flipped so White sits at the TOP-MIDDLE of the FRONT FACE.',
        whenBg: 'Ръбът е горе, но обърнат — белият стикер е на горния ред посредата на ПРЕДНАТА страна.',
        actionSummary: 'Turn Front clockwise (F) to shift it to Front-Right, then lift Right UP (R).',
        actionSummaryBg: 'Завъртете лицето по часовника (F), за да слезе вдясно, после вдигнете с R.',
        description: 'Flip a misoriented front-top edge cleanly onto the top Daisy using F (sideways) followed by R (up). Make sure top-right is empty first!',
        descriptionBg: 'Завъртате предната стена надясно (F), с което парчето преминава в Случай 2, и веднага го качвате с R. Освободете горния десен слот с U, ако е зает!',
        algorithm: 'F R',
        setupMoves: "R F'",
      },
      {
        id: 'daisy_bottom_front',
        name: 'Front-Bottom Edge → F\' R',
        nameBg: 'Долу отпред → F\' R',
        badge: 'Case 4 · 2 Moves (F\' R)',
        badgeBg: 'Случай 4 · 2 хода (F\' R)',
        when: 'Yellow center is on top, and the white edge sticker sits on the BOTTOM-MIDDLE of the FRONT FACE.',
        whenBg: 'Белият стикер на ръба е на долния ред посредата на ПРЕДНАТА страна.',
        actionSummary: 'Turn Front counter-clockwise (F\') to move it to Front-Right, then lift Right UP (R).',
        actionSummaryBg: 'Завъртете лицето обратно на часовника (F\'), за да отиде вдясно, после вдигнете с R.',
        description: 'Move a bottom-front white edge to the right side with F\', then lift it onto the yellow top face with R.',
        descriptionBg: 'С F\' премествате долния преден ръб вдясно (в позиция за Случай 2), след което го качвате горе с R.',
        algorithm: "F' R",
        setupMoves: 'R F',
      },
      {
        id: 'daisy_underneath',
        name: 'Bottom Face Edge → F2',
        nameBg: 'Отдолу на основата → F2',
        badge: 'Case 5 · 180° (F2)',
        badgeBg: 'Случай 5 · 180° (F2)',
        when: 'Peek under the cube: the white edge sticker faces STRAIGHT DOWN on the bottom layer.',
        whenBg: 'Погледнете под кубчето — белият стикер гледа право НАДОЛУ на долната основа (под предния ръб).',
        actionSummary: 'Rotate the Front face 180° (F2) to swing it from the bottom directly to the top petal!',
        actionSummaryBg: 'Завъртете предната страна на 180° (F2), за да се качи от дъното право горе!',
        description: 'A white sticker facing straight down on the bottom face only needs a half turn F2 (making sure the top-front slot is empty first).',
        descriptionBg: 'Когато белият стикер сочи право надолу, завъртете предната стена два пъти (F2 — 180°), след като проверите че горното предно място е свободно.',
        algorithm: 'F2',
        setupMoves: '',
      },
    ],
  },
  {
    stepNumber: 2,
    id: 'white_cross',
    title: 'The White Cross',
    titleBg: 'Бял Кръст',
    subtitle: 'Dropping Daisy petals to the bottom white cross',
    subtitleBg: 'Сваляне на маргаритката и напасване на белия кръст',
    goal: 'Form a white cross around the bottom white center (D), with each edge side-sticker matching its adjacent lateral center (Green, Red, Blue, Orange).',
    goalBg: 'Изграждане на бял кръст около долния бял център (D), при който страничните цветове на всеки от 4-те ръба съвпадат с центъра над него (Зелен, Червен, Син, Оранжев).',
    detailedGuide: [
      'Start with the Yellow center UP (U) and the 4 Daisy petals completed from Step 1.',
      'Look at the front petal’s SIDE sticker (Green, Red, Blue, or Orange) and turn only the UP layer (U) until it matches the center color below it.',
      'Rotate that front face 180° (F2, R2, B2, or L2) to drop the matched edge straight down onto the bottom white center.',
      'Repeat matching and dropping 180° for all 4 petals (and use Cases 2–3 if any edge is flipped or stuck in the middle layer)!'
    ],
    detailedGuideBg: [
      'Започнете с ЖЪЛТИЯ център НАГОРЕ (U) и готовата „Маргаритка“ (4 бели венчелистчета) от Стъпка 1.',
      'Погледнете СТРАНИЧНИЯ цвят на предното бяло венчелистче и въртете само горната страна (U), докато съвпадне с центъра под него.',
      'Завъртете тази стена на 180° (F2, R2, B2 или L2), за да слезе ръбът директно долу около белия център.',
      'Повторете за всички 4 венчелистчета (а при обърнат или заклещен в средния пояс ръб ползвайте Случаи 2 и 3)!'
    ],
    algorithm: "F R' D' R F2",
    algorithmName: 'Edge Insertion & Alignment',
    algorithmNameBg: 'Вмъкване и напасване на ръб',
    setupAlgorithm: "D2 R' F' D R2 F2",
    mathExplanation: 'Action of generator turns on the edge set E. Moving edges into the U orbit without breaking already placed edges.',
    mathExplanationBg: 'Действие на генераторите върху множеството на ръбовете E. Придвижване на ръб в U орбитата, запазвайки вече поставените.',
    tips: 'Always check both colors of a cross piece: a white cross is only correct when the Green, Red, Blue, and Orange sides form vertical 2-sticker pairs with their centers!',
    tipsBg: 'Винаги проверявайте и двата цвята на ръба: белият кръст е правилен само когато зеленото, червеното, синьото и оранжевото съвпадат със страничните центрове!',
    cases: [
      {
        id: 'daisy',
        name: 'Drop Aligned Daisy Petal (F2)',
        nameBg: 'Сваляне на напаснато венчелистче (F2)',
        badge: 'Case 1 · Standard',
        badgeBg: 'Случай 1 · Основен',
        when: 'White edge is on the U face around Yellow center and its side sticker matches the front center.',
        whenBg: 'Белият ръб е горе около жълтия център и страничният му цвят вече съвпада с предния център.',
        actionSummary: 'Turn Front 180° (F2) to drop it cleanly into the bottom cross.',
        actionSummaryBg: '180° завъртане (F2) го сваля директно на място в основата.',
        description: 'Match side color with its center (e.g. Green above Green), then rotate 180° (F2) down to the white center.',
        descriptionBg: 'Напаснете страничния цвят с центъра под него (напр. зелено над зелено) и завъртете на 180° (F2) към белия център.',
        algorithm: 'F2',
        setupMoves: 'F2',
      },
      {
        id: 'flipped_bottom',
        name: 'Flipped Edge on Bottom',
        nameBg: 'Обърнат долен ръб',
        badge: 'Case 2 · Wrong Flip',
        badgeBg: 'Случай 2 · Обърнат',
        when: 'Piece sits in the bottom D layer between right centers, but White faces Front instead of Down.',
        whenBg: 'Ръбът вече е долу на белия слой, но белият стикер сочи напред вместо надолу към основата.',
        actionSummary: 'Lift sideways and re-insert oriented (F\' U\' R U) in 4 moves.',
        actionSummaryBg: 'Обръща го правилно за 4 хода (F\' U\' R U), без да разваля другите ръбове.',
        description: 'White sticker on D slot is flipped sideways. Execute F\' U\' R U to orient White facing down.',
        descriptionBg: 'Бял ръб на долния слой, при който бялото сочи напред вместо надолу. F\' U\' R U го обръща правилно.',
        algorithm: "F' U' R U",
        setupMoves: "U' R' U F",
      },
      {
        id: 'equatorial',
        name: 'Stuck in Middle Layer',
        nameBg: 'Ръб в средния слой',
        badge: 'Case 3 · Middle Belt',
        badgeBg: 'Случай 3 · Среден пояс',
        when: 'White edge is trapped horizontally in the middle layer (between F and R) instead of Top or Bottom.',
        whenBg: 'Белият ръб е заклещен странично в средния пояс и не може да слезе директно с F2.',
        actionSummary: 'Pop up to top layer safely with R U R\'.',
        actionSummaryBg: 'Извежда го безопасно в горния слой чрез R U R\'.',
        description: 'Bring middle-layer edge safely into the top Daisy layer without breaking completed bottom edges.',
        descriptionBg: 'Качете ръба от средния пояс горе чрез R U R\', без да развалите вече подредените долни ръбове.',
        algorithm: "R U R'",
        setupMoves: "R U' R'",
      },
    ],
  },
  {
    stepNumber: 3,
    id: 'first_layer_corners',
    title: 'White Corners (First Layer)',
    titleBg: 'Бели Върхове (Първи Слой)',
    subtitle: 'Completing the entire first layer',
    subtitleBg: 'Завършване на целия първи слой',
    goal: 'Place all 4 white corners into their correct bottom slots with white facing down, forming matching solid color rows along the bottom edge.',
    goalBg: 'Поставяне на 4-те бели ъгъла на правилните им долни позиции с бяло надолу — цялата долна основа става бяла с еднакви долни редове отстрани.',
    detailedGuide: [
      'Find a corner piece in the top layer (U) that contains a White sticker along with two side colors (e.g. White + Green + Red).',
      'Turn the UP face (U) until that corner sits at Front-Right-Top (UFR), directly above its matching corner slot (between Green and Red centers).',
      'Check which direction the White sticker faces: Right (Case 1), Front (Case 2), or Straight Up (Case 3).',
      'Apply the corresponding trigger until the corner drops cleanly into the bottom slot with White facing Down. Repeat for all 4 corners!'
    ],
    detailedGuideBg: [
      'Намерете на горния слой (U) ъгъл, който има бял стикер и два други цвята (напр. бяло + зелено + червено).',
      'Завъртете само горната страна (U), така че този ъгъл да застане горе-вдясно (UFR) — точно над ъгъла между зеления и червения център.',
      'Проверете накъде сочи белият му стикер: Надясно (Случай 1), Напред (Случай 2) или Право Нагоре (Случай 3).',
      'Приложете точната формула (или повтаряйте десния тригер R U R\' U\'), докато ъгълът влезе долу с бяло надолу. Повторете за 4-те ъгъла!'
    ],
    algorithm: "R U R' U'",
    algorithmName: 'Right Trigger [R, U]',
    algorithmNameBg: 'Десен тригер: Комутаторен фрагмент [R, U]',
    setupAlgorithm: "R U R' U' R U R' U'",
    mathExplanation: 'The 4-move sequence is the canonical trigger [R, U] = R U R⁻¹ U⁻¹. Repeating it 1 to 5 times cycles and twists the corner piece into place while restoring the remaining cube structure.',
    mathExplanationBg: '4-ходовата последователност е каноничният тригер [R, U] = R U R⁻¹ U⁻¹. Повтарянето му 1 до 5 пъти завърта и поставя върха на място, запазвайки останалата структура.',
    tips: 'If a white corner is stuck in a wrong bottom slot, perform R U R\' U\' once to pop it up into the top layer first.',
    tipsBg: 'Ако бял ъгъл е заклещен долу на грешно място или накриво, направете веднъж R U R\' U\', за да го качите на горния слой.',
    cases: [
      {
        id: 'white_right',
        name: 'White Facing Right',
        nameBg: 'Бялото сочи Надясно',
        badge: 'Case 1 · 3 Moves',
        badgeBg: 'Случай 1 · Най-бърз (3 хода)',
        when: 'White sticker on the UFR corner faces Right (towards Red side).',
        whenBg: 'Белият стикер на горния десен ъгъл гледа надясно (към червената страна).',
        actionSummary: 'Fastest insertion: just 3 moves (R U R\').',
        actionSummaryBg: 'Влиза директно с 3 хода (R U R\') или 1 тригер.',
        description: 'White faces Right: fast 3-move insertion R U R\' drops the corner straight into place.',
        descriptionBg: 'Когато бялото сочи надясно, ъгълът влиза директно само с 3 хода: R U R\'.',
        algorithm: "R U R'",
        setupMoves: "R U' R'",
      },
      {
        id: 'white_front',
        name: 'White Facing Front',
        nameBg: 'Бялото сочи Напред',
        badge: 'Case 2 · Front Face',
        badgeBg: 'Случай 2 · Към вас',
        when: 'White sticker on the UFR corner faces straight towards you (Green front side).',
        whenBg: 'Белият стикер на горния десен ъгъл гледа директно напред към вас.',
        actionSummary: 'Insert smoothly with U R U\' R\' (or 5× Right Trigger).',
        actionSummaryBg: 'Вмъкване с 4 хода (U R U\' R\') или 5× десен тригер.',
        description: 'White faces Front: move U away first, lift Right, then slot it in via U R U\' R\'.',
        descriptionBg: 'Когато бялото сочи напред, отведете го с U наляво и го вмъкнете с U R U\' R\'.',
        algorithm: "U R U' R'",
        setupMoves: "R U R' U'",
      },
      {
        id: 'white_up',
        name: 'White Facing Up',
        nameBg: 'Бялото сочи Нагоре',
        badge: 'Case 3 · Facing Sky',
        badgeBg: 'Случай 3 · Нагоре (3× тригер)',
        when: 'White sticker on UFR sits on the top U face pointing straight up toward Yellow center.',
        whenBg: 'Белият стикер лежи отгоре на жълтата стена и сочи право нагоре.',
        actionSummary: 'Reorients down using R U2 R\' U\' R U R\' (= 3× trigger).',
        actionSummaryBg: 'Изисква 3 завъртания на тригера: R U2 R\' U\' R U R\'.',
        description: 'White points straight Up: perform the triple trigger R U2 R\' U\' R U R\' to twist it down into DFR.',
        descriptionBg: 'Когато бялото сочи право нагоре, се обръща с тройния тригер R U2 R\' U\' R U R\'.',
        algorithm: "R U2 R' U' R U R'",
        setupMoves: "R' U' R U R' U' R U R' U' R",
      },
    ],
  },
  {
    stepNumber: 4,
    id: 'second_layer_edges',
    title: 'Second Layer (Middle Edges)',
    titleBg: 'Втори Слой (Средни Ръбове)',
    subtitle: 'Inserting the 4 equatorial edges',
    subtitleBg: 'Вмъкване на 4-те екваториални ръба',
    goal: 'Solve the middle layer by slotting the 4 non-yellow edges (FR, FL, BR, BL) so the entire bottom two layers are solved.',
    goalBg: 'Подреждане на 4-те средни ръба без жълто (FR, FL, BR, BL), с което долните два слоя стават напълно готови.',
    detailedGuide: [
      'Inspect the 4 edges on the top Yellow layer and find one that has NO Yellow on either sticker (e.g. Green + Red).',
      'Turn UP (U) until the edge’s front sticker lines up vertically with its center color, forming an upside-down "T".',
      'Look at the TOP sticker of that edge to decide direction: does that color match the RIGHT center (Case 1) or the LEFT center (Case 2)?',
      'First push the edge AWAY from its target slot (U if going Right; U\' if going Left), then insert it. If only yellow edges remain on top, use Case 3 to eject a wrong middle edge!'
    ],
    detailedGuideBg: [
      'Огледайте 4-те ръба на горния жълт слой и намерете такъв, който НЯМА жълт цвят (напр. зелено и червено).',
      'Завъртете горната страна (U), докато предният цвят на ръба съвпадне с предния център (образува се обърната буква „Т“).',
      'Погледнете ГОРНИЯ стикер на този ръб, за да решите посоката: дали съвпада с ДЕСНИЯ център (Случай 1) или с ЛЕВИЯ (Случай 2).',
      'Винаги първо бутнете ръба В ОБРАТНА посока (U за Надясно; U\' за Наляво) и вмъкнете. Ако горе има само жълти ръбове, ползвайте Случай 3!'
    ],
    algorithm: "U R U' R' U' F' U F",
    algorithmName: 'Right-Edge Insertion (Conjugated Commutator)',
    algorithmNameBg: 'Вмъкване надясно (Конюгиран комутатор)',
    setupAlgorithm: "F' U' F U R U R' U'",
    mathExplanation: 'A conjugated commutator of form g = [R, U] · [F\', U\']. It operates on the stabilizer Stab_G(Layer 1), leaving the entire solved first layer invariant!',
    mathExplanationBg: 'Конюгиран комутатор от вида g = [R, U] · [F\', U\']. Той действа в стабилизатора Stab_G(Слой 1), оставяйки целия първи слой инвариантен!',
    tips: 'Memory trick: Always push AWAY first (if going Right, first turn top Left with U; if going Left, turn top Right with U\').',
    tipsBg: 'Трик за запомняне: Винаги първо „бягате“ от целта (ако парчето отива Надясно, първият ход U го бута наляво; ако е Наляво, U\' го бута надясно).',
    cases: [
      {
        id: 'insert_right',
        name: 'Insert to the Right (FR)',
        nameBg: 'Вмъкване Надясно (FR)',
        badge: 'Case 1 · Goes Right',
        badgeBg: 'Случай 1 · Вдясно',
        when: 'Front color matches center ("T" shape), and TOP sticker color matches the RIGHT center (Red).',
        whenBg: 'Предният цвят прави „Т“ със зеления център, а горният цвят на ръба съвпада с ДЕСНИЯ център (червено).',
        actionSummary: 'Push away left (U), right trigger, rotate F face to close.',
        actionSummaryBg: 'Бутате наляво (U) → десен тригер → затваряте отпред.',
        description: 'Edge slots from top layer into the front-right middle position using U R U\' R\' U\' F\' U F.',
        descriptionBg: 'Ръбът от горния слой влиза в предно-десния среден слот (FR) чрез U R U\' R\' U\' F\' U F.',
        algorithm: "U R U' R' U' F' U F",
        setupMoves: "F' U' F U R U R' U'",
      },
      {
        id: 'insert_left',
        name: 'Insert to the Left (FL Mirror)',
        nameBg: 'Вмъкване Наляво (FL Огледален)',
        badge: 'Case 2 · Goes Left',
        badgeBg: 'Случай 2 · Вляво',
        when: 'Front color matches center ("T" shape), and TOP sticker color matches the LEFT center (Orange).',
        whenBg: 'Предният цвят прави „Т“ със зеления център, а горният цвят на ръба съвпада с ЛЕВИЯ център (оранжево).',
        actionSummary: 'Mirror formula: start with U\' pushing right.',
        actionSummaryBg: 'Огледална формула: стартира с U\' надясно → ляв тригер.',
        description: 'Edge slots from top layer into the front-left middle position using U\' L\' U L U F U\' F\'.',
        descriptionBg: 'Ръбът от горния слой влиза в предно-левия среден слот (FL) чрез U\' L\' U L U F U\' F\'.',
        algorithm: "U' L' U L U F U' F'",
        setupMoves: "F U' F' U' L' U' L U",
      },
      {
        id: 'stuck_middle',
        name: 'Edge Stuck or Flipped in Middle',
        nameBg: 'Заклещен / Обърнат в средния слой',
        badge: 'Case 3 · Eject First',
        badgeBg: 'Случай 3 · Изваждане',
        when: 'Every top edge contains Yellow, while a middle-layer edge is flipped or sitting in the wrong slot.',
        whenBg: 'Горе са останали само ръбове с жълто, а в средния пояс има обърнат или грешен ръб.',
        actionSummary: 'Use the Right algorithm once to push any yellow edge in and pop the stuck piece out.',
        actionSummaryBg: 'Изпълнете десния алгоритъм, за да го замените с жълт ръб и да го качите горе.',
        description: 'Insert a yellow edge into the wrong slot to free the stuck piece up to the top layer, then re-insert properly.',
        descriptionBg: 'Вмъкнете произволно жълто парче на негово място, за да излезе заклещеният ръб горе.',
        algorithm: "U R U' R' U' F' U F",
        setupMoves: "F' U' F U R U R' U'",
      },
    ],
  },
  {
    stepNumber: 5,
    id: 'yellow_cross',
    title: 'Top Yellow Cross',
    titleBg: 'Горен Жълт Кръст',
    subtitle: 'Orienting top layer edges',
    subtitleBg: 'Ориентиране на ръбовете на последния слой',
    goal: 'Orient all 4 yellow edges on the top face (U) to form a yellow cross. Side alignment and corner colors do NOT matter yet.',
    goalBg: 'Ориентиране на 4-те жълти ръба горе (U) във формата на жълт кръст (Точка → L-форма → Линия → Кръст). Страничните цветове и ъглите още нямат значение.',
    detailedGuide: [
      'Look strictly at the center + 4 edges on the top Yellow face (U) and ignore the corners completely.',
      'You will see one of 3 patterns before the cross: a Dot (Case 3), an L-shape (Case 1), or a Line (Case 2).',
      'Always orient the cube using U first: for the L-shape hold it at 9 and 12 o\'clock (top-left); for the Line hold it horizontally.',
      'Execute the same single formula F R U R\' U\' F\'! Notice the sequence: Dot → L-shape → Line → Cross.'
    ],
    detailedGuideBg: [
      'Гледайте САМО центъра и четирите ръба на горната жълта страна (U) — игнорирайте напълно 4-те горни ъгъла.',
      'Ще видите една от 3 форми: Точка (Случай 3), L-форма (Случай 1) или Линия (Случай 2).',
      'Подравнете правилно с U преди да започнете: L-формата на 9 и 12 часа (горе-вляво); Линията — хоризонтално.',
      'Изпълнете една и съща формула F R U R\' U\' F\'! Всяко изпълнение ви придвижва точно с 1 стъпка: Точка → L-форма → Линия → Кръст.'
    ],
    algorithm: "F R U R' U' F'",
    algorithmName: 'F · [R, U] · F⁻¹ (Conjugate of Commutator)',
    algorithmNameBg: 'F · [R, U] · F⁻¹ (Конюгат на комутатора)',
    setupAlgorithm: "F U R U' R' F'",
    mathExplanation: 'Conjugating the right trigger [R, U] by F flips exactly 2 edges on the top face without permuting or flipping lower layer pieces. Edge flip sum invariant Σ flip ≡ 0 (mod 2) is strictly conserved.',
    mathExplanationBg: 'Конюгирането на тригера [R, U] с F обръща точно 2 ръба на горната страна. Инвариантът за сумата от обръщания Σ flip ≡ 0 (mod 2) се спазва стриктно.',
    tips: 'Never hold the line vertically! A vertical line spins in circles; turning U 90° so it lies horizontally solves the cross in 1 execution.',
    tipsBg: 'Никога не дръжте линията вертикално! Завъртете я с U да стане хоризонтална и кръстът излиза веднага.',
    cases: [
      {
        id: 'l_shape',
        name: 'L-Shape (9 & 12 o\'clock)',
        nameBg: 'L-образна форма (9 и 12 ч.)',
        badge: 'Case 1 · Two Adjacent',
        badgeBg: 'Случай 1 · L-форма (2 съседни)',
        when: 'Two adjacent yellow edges face Up forming an L-hook (ignore yellow corners!).',
        whenBg: 'Два съседни ръба сочат с жълтото нагоре (образуват стрелка / „Г“-образна форма).',
        actionSummary: 'Hold at top-left (9 & 12 o\'clock) → run formula → get Line (then repeat once for Cross).',
        actionSummaryBg: 'Дръжте на 9 и 12 ч. → дава Линия → повторете още веднъж за Кръст.',
        description: 'Hold the small yellow L at top-left (9 and 12 o\'clock), execute F R U R\' U\' F\' to reach Line, then repeat.',
        descriptionBg: 'Дръжте малката жълта „L“-форма горе-вляво (на 9 и 12 часа) и изпълнете алгоритъма.',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' F' U F U R U' R' F'",
      },
      {
        id: 'horizontal_line',
        name: 'Horizontal Line',
        nameBg: 'Хоризонтална линия',
        badge: 'Case 2 · Straight Bar',
        badgeBg: 'Случай 2 · Линия (1 стъпка до кръст)',
        when: 'Two opposite yellow edges form a straight bar with the yellow center across the top.',
        whenBg: 'Два срещуположни жълти ръба правят права линия през центъра (само 1 алгоритъм ви дели от кръста!).',
        actionSummary: 'Hold bar horizontally (left-to-right) and execute once to finish Cross!',
        actionSummaryBg: 'Дръжте линията хоризонтално и изпълнете веднъж — Жълтият кръст е готов!',
        description: 'Hold the yellow line horizontally (left-to-right) and execute F R U R\' U\' F\' once to get the Yellow Cross!',
        descriptionBg: 'Дръжте жълтата линия хоризонтално (отляво-надясно) и изпълнете алгоритъма веднъж за готов кръст!',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' F'",
      },
      {
        id: 'dot',
        name: 'Dot (Center Only)',
        nameBg: 'Точка (Само жълт център)',
        badge: 'Case 3 · 0 Edges Up',
        badgeBg: 'Случай 3 · Точка (0 жълти ръба)',
        when: 'NONE of the 4 top edges have yellow facing Up — only the center is yellow.',
        whenBg: 'Нито един от 4-те горни ръба не е обърнат с жълтото нагоре — свети само жълтият център.',
        actionSummary: 'Execute once from ANY angle → produces L-shape (Case 1).',
        actionSummaryBg: 'Изпълнете веднъж от произволен ъгъл → превръща се в L-форма.',
        description: 'Execute F R U R\' U\' F\' from any angle to form the L-shape, rotate L to 9 & 12 o\'clock, and continue.',
        descriptionBg: 'Изпълнете от произволен ъгъл, за да получите L-образна форма, после я сложете на 9 и 12 часа.',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' F' U2 F U R U' R' F' U F U R U' R' F'",
      },
    ],
  },
  {
    stepNumber: 6,
    id: 'align_yellow_edges',
    title: 'Align Yellow Cross Edges',
    titleBg: 'Напасване на Жълтите Ръбове',
    subtitle: 'Matching edge side colors with lateral centers',
    subtitleBg: 'Съвпадане на страничните цветове на ръбовете с центровете',
    goal: 'Rotate the U face and swap top cross edges using R U R\' U R U2 R\' U until all 4 cross edges match their side center colors (Green, Red, Blue, Orange).',
    goalBg: 'Завъртете горната страна (U) и разменете ръбовете на кръста чрез R U R\' U R U2 R\' U, докато и четирите им странични цвята съвпаднат със съответните центрове.',
    detailedGuide: [
      'Rotate ONLY the top layer (U) while inspecting the 4 lateral colors of your yellow cross.',
      'Mathematically, you can ALWAYS turn U so that either ALL 4 match (Case 3), 2 ADJACENT edges match (Case 1), or 2 OPPOSITE edges match (Case 2).',
      'If 2 adjacent edges match, hold the cube so those two matching edges sit at the BACK (B) and RIGHT (R).',
      'Execute R U R\' U R U2 R\' U to swap the remaining two edges (Front and Left)! If you had opposite edges, execute once from anywhere to turn it into Case 1.'
    ],
    detailedGuideBg: [
      'Завъртайте само горната страна (U) и следете страничните цветове под жълтия кръст (зелено, червено, синьо, оранжево).',
      'Винаги можете да завъртите U така, че да съвпадат или ВСИЧКИ 4 (Случай 3), или 2 СЪСЕДНИ (Случай 1), или 2 СРЕЩУПОЛОЖНИ (Случай 2).',
      'При 2 съседни съвпадащи ръба завъртете целия куб, така че те да останат ОТЗАД (B) и ОТДЯСНО (R), а сбърканите — отпред и отляво.',
      'Изпълнете R U R\' U R U2 R\' U — алгоритъмът разменя предния и левия ръб! При 2 срещуположни направете формулата веднъж и ще получите 2 съседни.'
    ],
    algorithm: "R U R' U R U2 R' U",
    algorithmName: 'Edge Alignment Algorithm (Sune variant)',
    algorithmNameBg: 'Алгоритъм за размяна на ръбове (Вариант на Sune)',
    setupAlgorithm: "U' R U2 R' U' R U' R'",
    mathExplanation: 'The transformation cycles 3 edges on the top layer without altering any edge flips or affecting the completed first two layers (F2L). Edge flip invariant Σ flip ≡ 0 (mod 2) remains conserved.',
    mathExplanationBg: 'Трансформацията циклира 3 ръба на горния слой, без да променя ориентацията им и без да засяга първите два слоя (F2L). Инвариантът за сумата от обръщания остава запазен.',
    tips: 'Only look at the 4 cross edges here. Even if corners match or mismatch, ignore them until Step 6!',
    tipsBg: 'Гледайте само 4-те централни ръба на горния слой — все още не обръщайте внимание на ъглите!',
    cases: [
      {
        id: 'adjacent_swap',
        name: '2 Adjacent Edges Match (Back & Right)',
        nameBg: '2 Съседни съвпадащи (Отзад и Отдясно)',
        badge: 'Case 1 · Adjacent Pair',
        badgeBg: 'Случай 1 · Съседни (1 алгоритъм)',
        when: 'Turning U aligns 2 touching edges (e.g. Back & Right), while the other 2 adjacent edges (Front & Left) are swapped.',
        whenBg: 'След завъртане с U съвпадат 2 съседни стени (напр. Отзад и Отдясно), а Предният и Левият ръб са разменени.',
        actionSummary: 'Keep matching edges at Back (B) & Right (R), run formula once → all 4 match!',
        actionSummaryBg: 'Дръжте готовите отзад и вдясно → 1 изпълнение решава всички 4!',
        description: 'With matching edges held at Back and Right, R U R\' U R U2 R\' U swaps Front and Left edges cleanly.',
        descriptionBg: 'При съвпадащи ръбове отзад и отдясно, алгоритъмът разменя предния и левия ръб и подрежда кръста.',
        algorithm: "R U R' U R U2 R' U",
        setupMoves: "U' R U2 R' U' R U' R'",
      },
      {
        id: 'opposite_swap',
        name: '2 Opposite Edges Match (Front & Back)',
        nameBg: '2 Срещуположни съвпадащи (Отпред и Отзад)',
        badge: 'Case 2 · Opposite Pair',
        badgeBg: 'Случай 2 · Срещуположни (2 стъпки)',
        when: 'Two opposite edges align (e.g. Front Green matches & Back Blue matches), while Left and Right are swapped.',
        whenBg: 'Съвпадат два срещуположни ръба (напр. Зелено отпред и Синьо отзад), а Левият и Десният са разменени.',
        actionSummary: 'Run formula once → turn U to find 2 adjacent matching edges (Case 1) → repeat!',
        actionSummaryBg: 'Изпълнете веднъж → завъртете U за 2 съседни (Случай 1) → повторете!',
        description: 'Execute R U R\' U R U2 R\' U once to convert into adjacent matching edges, put them at Back/Right and repeat.',
        descriptionBg: 'Изпълнете алгоритъма веднъж, за да превърнете позицията в съседни съвпадащи ръбове, после завъртете U и повторете.',
        algorithm: "R U R' U R U2 R' U",
        setupMoves: "U' R U2 R' U' R U' R' U' R U2 R' U' R U' R'",
      },
      {
        id: 'all_aligned',
        name: 'All 4 Edges Already Match',
        nameBg: 'Всички 4 ръба вече съвпадат',
        badge: 'Case 3 · Already Done',
        badgeBg: 'Случай 3 · Готово за Стъпка 6',
        when: 'A simple U turn aligns all 4 cross edge side colors (Green, Red, Blue, Orange) with their centers simultaneously.',
        whenBg: 'Само с едно завъртане на U всички 4 странични цвята на кръста застават точно над съответните си центрове.',
        actionSummary: 'No swap algorithm needed — proceed straight to Step 6!',
        actionSummaryBg: 'Не е нужен алгоритъм — минавате директно към Стъпка 6!',
        description: 'All 4 edges match their centers. Move directly to Step 6!',
        descriptionBg: 'И четирите ръба съвпадат с центровете си. Преминете директно към Стъпка 6!',
        algorithm: '',
        setupMoves: '',
      },
    ],
  },
  {
    stepNumber: 7,
    id: 'position_yellow_corners',
    title: 'Position Yellow Corners',
    titleBg: 'Позициониране на Жълтите Върхове',
    subtitle: 'Moving corners to their correct slots',
    subtitleBg: 'Разполагане на върховете на правилните места',
    goal: 'Cycle the 4 top yellow corner pieces into their geometrically correct home slots (where their 3 colors match the 3 adjacent faces), regardless of corner twist.',
    goalBg: 'Поставяне на 4-те жълти ъгъла на точните им места (между 3-те цвята, които съдържат), БЕЗ значение дали жълтото сочи нагоре или настрани.',
    detailedGuide: [
      'A corner is in the RIGHT SLOT if its 3 stickers match the 3 center colors meeting at that corner (e.g. Yellow+Green+Red corner sitting between Yellow, Green, and Red centers — even if twisted!).',
      'DO NOT turn U anymore (so you don\'t undo Step 5). Count how many corners are in the right slot: 1 (Case 1), 0 (Case 2), or all 4 (move to Step 7).',
      'If 1 corner is in place, hold it at FRONT-RIGHT-TOP (UFR) and execute U R U\' L\' U R\' U\' L. It stays locked while the other 3 corners rotate.',
      'Check if all 4 are now in their home spots. If not, repeat the algorithm one more time!'
    ],
    detailedGuideBg: [
      'Един ъгъл е НА ПРАВИЛНОТО МЯСТО, ако трите му цвята съвпадат с центровете на трите стени около него (напр. Жълто-Зелено-Червеният ъгъл е между жълтия, зеления и червения център — макар и завъртян!).',
      'Вече НЕ въртете горната страна U, за да пазите готовия кръст. Пребройте верните ъгли: 1 (Случай 1), 0 (Случай 2) или 4 (готов за Стъпка 7).',
      'При 1 верен ъгъл го дръжте ОТПРЕД-ВДЯСНО (UFR) и изпълнете U R U\' L\' U R\' U\' L. Той остава неподвижен, а останалите 3 се преместват.',
      'Ако след първия път останалите 3 ъгъла още не са по местата си, изпълнете формулата още веднъж от същата позиция!'
    ],
    algorithm: "U R U' L' U R' U' L",
    algorithmName: 'Niklas Corner Permutation',
    algorithmNameBg: 'Алгоритъм на Никлас (Пермутация на върхове)',
    setupAlgorithm: "L' U R U' L U R' U'",
    mathExplanation: 'A commutator-based 3-cycle of corners that leaves all 12 edges and the first two layers completely unchanged. It operates within the alternating group A_4, preserving permutation parity.',
    mathExplanationBg: '3-цикъл на върхове на базата на комутатор, който оставя всички 12 ръба и долните два слоя напълно непроменени. Действа в алтерниращата група A_4, запазвайки четността на пермутацията.',
    tips: 'Think carefully about colors, not twist: a Yellow-Green-Red corner showing Red on top, Yellow on front, and Green on right IS ALREADY in its correct home slot!',
    tipsBg: 'Гледайте само дали 3-те цвята принадлежат на ъгъла! Ако ъгълът между Жълто/Зелено/Червено има точно тези 3 цвята, той е на мястото си и се завърта чак в Стъпка 7.',
    cases: [
      {
        id: 'one_corner_correct',
        name: '1 Corner in Right Spot (Hold Front-Right)',
        nameBg: '1 Верен ъгъл (Дръжте отпред-вдясно)',
        badge: 'Case 1 · Cycle Other 3',
        badgeBg: 'Случай 1 · Един верен ъгъл',
        when: 'Exactly 1 corner piece sits at the intersection matching all 3 of its colors; the other 3 are in wrong slots.',
        whenBg: 'Точно 1 ъгъл има правилните 3 цвята за своята позиция (сложете го в UFR), а другите 3 са разменени.',
        actionSummary: 'Hold correct corner at UFR and run Niklas (1× or 2×) until all 4 sit in their spots.',
        actionSummaryBg: 'Дръжте верния в UFR и пуснете Никлас 1× или 2×, за да наредите всички 4.',
        description: 'Keep the 1 correctly positioned corner at Front-Right-Top (UFR) and cycle the other 3 corners via U R U\' L\' U R\' U\' L.',
        descriptionBg: 'Дръжте верния връх отпред-вдясно (UFR) и циклирайте останалите 3 върха с алгоритъма (веднъж или два пъти).',
        algorithm: "U R U' L' U R' U' L",
        setupMoves: "L' U R U' L U R' U'",
      },
      {
        id: 'no_corners_correct',
        name: '0 Corners in Right Spot',
        nameBg: 'Нито един верен ъгъл (0 / 4)',
        badge: 'Case 2 · Run Once First',
        badgeBg: 'Случай 2 · Нула верни ъгли',
        when: 'ALL 4 corners are in wrong places (e.g. Yellow-Green-Red corner is sitting on the Blue/Orange side).',
        whenBg: 'Всички 4 горни ъгъла са на грешни места (нито един не съвпада с трите центъра около себе си).',
        actionSummary: 'Run Niklas once from ANY face → exactly 1 corner enters its slot → switch to Case 1.',
        actionSummaryBg: 'Изпълнете веднъж от произволна страна → появява се 1 верен ъгъл (Случай 1).',
        description: 'Execute Niklas once from any angle; exactly 1 corner will now move into its correct home slot, then continue with Case 1.',
        descriptionBg: 'Изпълнете Никлас веднъж от произволен ъгъл — след него точно 1 ъгъл ще застане на място и минавате на Случай 1.',
        algorithm: "U R U' L' U R' U' L",
        setupMoves: "L' U R U' L U R' U' U L' U R U' L U R' U'",
      },
    ],
  },
  {
    stepNumber: 8,
    id: 'orient_yellow_corners_solved',
    title: 'Orient Yellow Corners (Final Solve!)',
    titleBg: 'Ориентиране на Жълтите Върхове (Финално Решение!)',
    subtitle: 'Twisting corners in place to complete the cube',
    subtitleBg: 'Завъртане на върховете на място за пълно нареждане',
    goal: 'Twist each remaining corner in place using R\' D\' R D so all yellow stickers face Up, completely solving the Rubik\'s Cube!',
    goalBg: 'Завъртане на последните ъгли на място чрез R\' D\' R D, така че всички жълти стикери да сочат нагоре и целият куб да е 100% нареден!',
    detailedGuide: [
      'Rotate the whole cube in your hands (if needed) to place an UNSOLVED corner at Front-Right-Top (UFR). Lock your grip: NEVER turn the whole cube again!',
      'Always perform full 4-move sets of R\' D\' R D (never skip the final D!). Notice if Yellow faces Right (Case 1: 2 sets) or Front (Case 2: 4 sets).',
      'Keep repeating R\' D\' R D until that single corner’s Yellow sticker points UP. Note: The bottom layers look temporarily scrambled — DO NOT PANIC! They auto-repair after twisting the remaining corners.',
      'Once that corner has Yellow on top, turn ONLY the UP layer (Case 3: U\') to bring the next unsolved corner into UFR and repeat R\' D\' R D until the entire cube snaps solved!'
    ],
    detailedGuideBg: [
      'Поставете един от НЕНАРЕДЕНИТЕ жълти ъгли отпред-вдясно (UFR) и фиксирайте коя стена гледа към вас. НЕ ВЪРТЕТЕ целия куб в ръцете си повече!',
      'Винаги правете ПЪЛНИ четворки R\' D\' R D (никога не пропускайте последния ход D!). Гледайте дали жълтото сочи Надясно (Случай 1: 2 пъти) или Напред (Случай 2: 4 пъти).',
      'ВАЖНО: Долните два слоя ще изглеждат временно разбъркани, докато въртите — това е напълно нормално и те ще се възстановят сами на финала!',
      'Щом жълтото на този ъгъл отиде отгоре, завъртете САМО горния слой (Случай 3: U\'), за да доведете следващия ненареден ъгъл в UFR, и повторете R\' D\' R D до пълно нареждане!'
    ],
    algorithm: "R' D' R D",
    algorithmName: 'Corner Orientation Commutator [R\', D\']',
    algorithmNameBg: 'Комутатор за ориентиране на върхове [R\', D\']',
    setupAlgorithm: "D' R' D R",
    mathExplanation: 'The order-6 commutator [R\', D\'] twists the corner at UFR by ±1 (mod 3). Since Σ twist ≡ 0 (mod 3), when all corners are oriented, the lower layers automatically restore to identity e!',
    mathExplanationBg: 'Комутаторът [R\', D\'] от ред 6 завърта върха в позиция UFR с ±1 (mod 3). Тъй като Σ twist ≡ 0 (mod 3), щом всички върхове се ориентират, долните слоеве автоматично се възстановяват до идентитета e!',
    tips: 'CRITICAL: Do NOT rotate the whole cube between corners AND do NOT forget the very last D move of R\' D\' R D! Only rotate the top face (U\') to switch corners.',
    tipsBg: 'КРИТИЧНО ПРАВИЛО: 1) Не изпускайте последния ход D! 2) Не въртете целия куб между отделните ъгли — въртете САМО горния капак (U\')!',
    cases: [
      {
        id: 'yellow_right',
        name: 'Yellow Facing Right (Repeat 2×)',
        nameBg: 'Жълтото сочи Надясно (2× повторения)',
        badge: 'Case 1 · Fast (8 moves)',
        badgeBg: 'Случай 1 · Надясно (2 пъти)',
        when: 'On the corner sitting at UFR, the Yellow sticker faces to the RIGHT (towards Red side).',
        whenBg: 'На ъгъла отпред-вдясно (UFR) жълтият стикер гледа НАДЯСНО.',
        actionSummary: 'Repeat R\' D\' R D exactly 2 times → yellow rotates up!',
        actionSummaryBg: 'Повторете R\' D\' R D точно 2 пъти → жълтото застава отгоре!',
        description: 'Execute R\' D\' R D twice (8 moves total): the corner twists counter-clockwise and Yellow faces Up!',
        descriptionBg: 'Изпълнете R\' D\' R D два пъти: върхът се завърта и жълтото отива отгоре (без да забравяте последния D!).',
        algorithm: "R' D' R D R' D' R D",
        setupMoves: "D' R' D R D' R' D R",
      },
      {
        id: 'yellow_front',
        name: 'Yellow Facing Front (Repeat 4×)',
        nameBg: 'Жълтото сочи Напред (4× повторения)',
        badge: 'Case 2 · Double (16 moves)',
        badgeBg: 'Случай 2 · Напред (4 пъти)',
        when: 'On the corner sitting at UFR, the Yellow sticker faces directly FRONT (towards you).',
        whenBg: 'На ъгъла отпред-вдясно (UFR) жълтият стикер гледа НАПРЕД към вас.',
        actionSummary: 'Repeat R\' D\' R D exactly 4 times → yellow rotates up!',
        actionSummaryBg: 'Повторете R\' D\' R D точно 4 пъти → жълтото застава отгоре!',
        description: 'Execute R\' D\' R D four times (16 moves total): the corner twists clockwise and Yellow faces Up!',
        descriptionBg: 'Изпълнете R\' D\' R D четири пъти: върхът се завърта и жълтото отива отгоре.',
        algorithm: "R' D' R D R' D' R D R' D' R D R' D' R D",
        setupMoves: "D' R' D R D' R' D R D' R' D R D' R' D R",
      },
      {
        id: 'next_corner',
        name: 'Bring Next Unsolved Corner (Turn U\' Only)',
        nameBg: 'Преход към следващ ъгъл (Само ход U\')',
        badge: 'Case 3 · Switch Corner',
        badgeBg: 'Случай 3 · Следващ ъгъл',
        when: 'The corner at UFR now has Yellow facing Up, while another corner on the top layer is still twisted.',
        whenBg: 'Ъгълът в UFR вече е с жълто отгоре, но друг ъгъл на горния слой все още е обърнат.',
        actionSummary: 'Turn ONLY the top face (U\' or U) — never rotate the whole cube — then repeat Case 1 or 2!',
        actionSummaryBg: 'Завъртете САМО горния слой с U\' (не целия куб!) и повторете Случай 1 или 2.',
        description: 'Rotate ONLY the top U layer to slide the next twisted corner into Front-Right-Top (UFR), keeping your grip fixed.',
        descriptionBg: 'Завъртете САМО горната стена (U\'), за да поставите следващия ненареден ъгъл в слота UFR, и продължете с R\' D\' R D.',
        algorithm: "U'",
        setupMoves: "U",
      },
    ],
  },
];

