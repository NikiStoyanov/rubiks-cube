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
  cornerTwistRawSum: number;
  cornerTwistSum: number;
  isCornerTwistValid: boolean;
  edgeFlipRawSum: number;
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
  static isIdentity(
    state: CubeState,
    reference: CubeState = RubikGroupAlgebra.createIdentityState(),
  ): boolean {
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

    const [e0, e1, e2, e3] = [4, 5, 6, 7];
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
    const invMoves = moves
      .slice()
      .reverse()
      .map((m) => {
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
   * Compute exact element order of the transformation mapping beforeState -> afterState
   * directly from disjoint cycle lengths and cumulative twists/flips (O(20), no string parsing).
   */
  static computeStateOrder(beforeState: CubeState, afterState: CubeState): number {
    const cornerPerm = RubikGroupAlgebra.getCornerPermutation(beforeState, afterState);
    const edgePerm = RubikGroupAlgebra.getEdgePermutation(beforeState, afterState);

    const cornerAtBefore = new Array<number>(8).fill(0);
    beforeState.corners.forEach((c) => (cornerAtBefore[c.pos] = c.id));

    const edgeAtBefore = new Array<number>(12).fill(0);
    beforeState.edges.forEach((e) => (edgeAtBefore[e.pos] = e.id));

    let totalOrder = 1;

    // Corner cycle orders (period multiplies by 3 when net twist along cycle != 0 mod 3)
    const visitedCorners = new Uint8Array(8);
    for (let i = 0; i < 8; i++) {
      if (visitedCorners[i]) continue;
      let curr = i;
      let len = 0;
      let twistSum = 0;
      while (!visitedCorners[curr]) {
        visitedCorners[curr] = 1;
        const id = cornerAtBefore[curr];
        const deltaO =
          (afterState.corners[id].orientation - beforeState.corners[id].orientation + 3) % 3;
        twistSum = (twistSum + deltaO) % 3;
        curr = cornerPerm.act(curr);
        len++;
      }
      const period = twistSum !== 0 ? len * 3 : len;
      totalOrder = Permutation.lcm(totalOrder, period);
    }

    // Edge cycle orders (period multiplies by 2 when net flip along cycle != 0 mod 2)
    const visitedEdges = new Uint8Array(12);
    for (let i = 0; i < 12; i++) {
      if (visitedEdges[i]) continue;
      let curr = i;
      let len = 0;
      let flipSum = 0;
      while (!visitedEdges[curr]) {
        visitedEdges[curr] = 1;
        const id = edgeAtBefore[curr];
        const deltaF =
          (afterState.edges[id].orientation - beforeState.edges[id].orientation + 2) % 2;
        flipSum = (flipSum + deltaF) % 2;
        curr = edgePerm.act(curr);
        len++;
      }
      const period = flipSum !== 0 ? len * 2 : len;
      totalOrder = Permutation.lcm(totalOrder, period);
    }

    return totalOrder;
  }

  /**
   * Analyze the transformation between two states.
   */
  static analyzeTransformation(
    beforeState: CubeState,
    afterState: CubeState,
    moveName: string,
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

    const order = RubikGroupAlgebra.computeStateOrder(beforeState, afterState);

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
          description:
            'Double turn U2 has order 2: (U2)^2 = e, producing 2-cycles of corners and edges.',
        };
      case 3:
        return {
          prime: 3,
          generatorAlgorithm: "R U' L' U R' U' L U",
          description:
            'Niklas commutator has order 3: (Niklas)^3 = e, producing a pure 3-cycle of corners.',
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
    generators: readonly StandardMove[],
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
      pieceType === 'corner'
        ? INITIAL_CORNERS.map((c) => c.name)
        : INITIAL_EDGES.map((e) => e.name);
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
    candidateMoves: readonly StandardMove[],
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

    const cornerTwistRawSum = state.corners.reduce(
      (sum, c) => sum + (((c.orientation % 3) + 3) % 3),
      0,
    );
    const cornerTwistSum = ((cornerTwistRawSum % 3) + 3) % 3;
    const isCornerTwistValid = cornerTwistSum === 0;

    const edgeFlipRawSum = state.edges.reduce((sum, e) => sum + (((e.orientation % 2) + 2) % 2), 0);
    const edgeFlipSum = ((edgeFlipRawSum % 2) + 2) % 2;
    const isEdgeFlipValid = edgeFlipSum === 0;

    const isValidOrbit = isCornerTwistValid && isEdgeFlipValid && isParityValid;
    const cosetIndex = cornerTwistSum * 4 + edgeFlipSum * 2 + (isParityValid ? 0 : 1);

    return {
      isValidOrbit,
      cornerTwistRawSum,
      cornerTwistSum,
      isCornerTwistValid,
      edgeFlipRawSum,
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

  /**
   * Builds a cube state belonging to exact coset (twistMod3, flipMod2, parityMismatch)
   * while preserving valid piece stickers and positions.
   */
  static createCosetState(
    baseState: CubeState,
    twistMod3: number,
    flipMod2: number,
    parityMismatch: boolean,
  ): CubeState {
    let next = RubikGroupAlgebra.repairToValidOrbit(baseState);
    const t = ((twistMod3 % 3) + 3) % 3;
    const f = ((flipMod2 % 2) + 2) % 2;

    if (t !== 0) {
      next = RubikGroupAlgebra.simulateCornerTwist(next, 0, t);
    }
    if (f !== 0) {
      next = RubikGroupAlgebra.simulateEdgeFlip(next, 0);
    }
    if (parityMismatch) {
      next = RubikGroupAlgebra.simulatePieceSwap(next);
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
    const faceCoords: Record<
      FaceName,
      { getCoords: (r: number, c: number) => { x: number; y: number; z: number } }
    > = {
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
              (ie) =>
                ie.homePos.x === coord.x && ie.homePos.y === coord.y && ie.homePos.z === coord.z,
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
              (ic) =>
                ic.homePos.x === coord.x && ic.homePos.y === coord.y && ic.homePos.z === coord.z,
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
  static reconstructFrom2DNet(net: Net2DFaces, lang: 'en' | 'bg' = 'en'): ReconstructionResult {
    const isBg = lang === 'bg';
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
        errors.push(
          isBg ? `Липсват данни за стена ${face}.` : `Missing face data for face ${face}`,
        );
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
        errors.push(
          isBg
            ? `Цвят ${fn} има ${colorCounts[fn]} стикера (очакват се точно 9).`
            : `Face ${fn} has ${colorCounts[fn]} stickers (expected exactly 9)`,
        );
      }
    }

    // Corner slot definitions: slotId, name, slotFaces, facelets ordered by CORNER_ORIENTED_FACES
    const cornerSlots: {
      slotId: number;
      name: string;
      slotFaces: readonly FaceName[];
      facelets: { face: FaceName; r: number; c: number }[];
    }[] = [
      {
        slotId: 0,
        name: 'UFL',
        slotFaces: CORNER_ORIENTED_FACES[0],
        facelets: [
          { face: 'U', r: 2, c: 0 },
          { face: 'L', r: 0, c: 2 },
          { face: 'F', r: 0, c: 0 },
        ],
      },
      {
        slotId: 1,
        name: 'UFR',
        slotFaces: CORNER_ORIENTED_FACES[1],
        facelets: [
          { face: 'U', r: 2, c: 2 },
          { face: 'F', r: 0, c: 2 },
          { face: 'R', r: 0, c: 0 },
        ],
      },
      {
        slotId: 2,
        name: 'UBR',
        slotFaces: CORNER_ORIENTED_FACES[2],
        facelets: [
          { face: 'U', r: 0, c: 2 },
          { face: 'R', r: 0, c: 2 },
          { face: 'B', r: 0, c: 0 },
        ],
      },
      {
        slotId: 3,
        name: 'UBL',
        slotFaces: CORNER_ORIENTED_FACES[3],
        facelets: [
          { face: 'U', r: 0, c: 0 },
          { face: 'B', r: 0, c: 2 },
          { face: 'L', r: 0, c: 0 },
        ],
      },
      {
        slotId: 4,
        name: 'DFL',
        slotFaces: CORNER_ORIENTED_FACES[4],
        facelets: [
          { face: 'D', r: 0, c: 0 },
          { face: 'F', r: 2, c: 0 },
          { face: 'L', r: 2, c: 2 },
        ],
      },
      {
        slotId: 5,
        name: 'DFR',
        slotFaces: CORNER_ORIENTED_FACES[5],
        facelets: [
          { face: 'D', r: 0, c: 2 },
          { face: 'R', r: 2, c: 0 },
          { face: 'F', r: 2, c: 2 },
        ],
      },
      {
        slotId: 6,
        name: 'DBR',
        slotFaces: CORNER_ORIENTED_FACES[6],
        facelets: [
          { face: 'D', r: 2, c: 2 },
          { face: 'B', r: 2, c: 0 },
          { face: 'R', r: 2, c: 2 },
        ],
      },
      {
        slotId: 7,
        name: 'DBL',
        slotFaces: CORNER_ORIENTED_FACES[7],
        facelets: [
          { face: 'D', r: 2, c: 0 },
          { face: 'L', r: 2, c: 0 },
          { face: 'B', r: 2, c: 2 },
        ],
      },
    ];

    // Edge slot definitions: slotId, name, slotFaces [Primary, Secondary], facelet coordinates
    const edgeSlots: {
      slotId: number;
      name: string;
      slotFaces: FaceName[];
      facelets: { face: FaceName; r: number; c: number }[];
    }[] = [
      {
        slotId: 0,
        name: 'UF',
        slotFaces: ['U', 'F'],
        facelets: [
          { face: 'U', r: 2, c: 1 },
          { face: 'F', r: 0, c: 1 },
        ],
      },
      {
        slotId: 1,
        name: 'UR',
        slotFaces: ['U', 'R'],
        facelets: [
          { face: 'U', r: 1, c: 2 },
          { face: 'R', r: 0, c: 1 },
        ],
      },
      {
        slotId: 2,
        name: 'UB',
        slotFaces: ['U', 'B'],
        facelets: [
          { face: 'U', r: 0, c: 1 },
          { face: 'B', r: 0, c: 1 },
        ],
      },
      {
        slotId: 3,
        name: 'UL',
        slotFaces: ['U', 'L'],
        facelets: [
          { face: 'U', r: 1, c: 0 },
          { face: 'L', r: 0, c: 1 },
        ],
      },
      {
        slotId: 4,
        name: 'FL',
        slotFaces: ['F', 'L'],
        facelets: [
          { face: 'F', r: 1, c: 0 },
          { face: 'L', r: 1, c: 2 },
        ],
      },
      {
        slotId: 5,
        name: 'FR',
        slotFaces: ['F', 'R'],
        facelets: [
          { face: 'F', r: 1, c: 2 },
          { face: 'R', r: 1, c: 0 },
        ],
      },
      {
        slotId: 6,
        name: 'BR',
        slotFaces: ['B', 'R'],
        facelets: [
          { face: 'B', r: 1, c: 0 },
          { face: 'R', r: 1, c: 2 },
        ],
      },
      {
        slotId: 7,
        name: 'BL',
        slotFaces: ['B', 'L'],
        facelets: [
          { face: 'B', r: 1, c: 2 },
          { face: 'L', r: 1, c: 0 },
        ],
      },
      {
        slotId: 8,
        name: 'DF',
        slotFaces: ['D', 'F'],
        facelets: [
          { face: 'D', r: 0, c: 1 },
          { face: 'F', r: 2, c: 1 },
        ],
      },
      {
        slotId: 9,
        name: 'DR',
        slotFaces: ['D', 'R'],
        facelets: [
          { face: 'D', r: 1, c: 2 },
          { face: 'R', r: 2, c: 1 },
        ],
      },
      {
        slotId: 10,
        name: 'DB',
        slotFaces: ['D', 'B'],
        facelets: [
          { face: 'D', r: 2, c: 1 },
          { face: 'B', r: 2, c: 1 },
        ],
      },
      {
        slotId: 11,
        name: 'DL',
        slotFaces: ['D', 'L'],
        facelets: [
          { face: 'D', r: 1, c: 0 },
          { face: 'L', r: 2, c: 1 },
        ],
      },
    ];

    const reconstructedCorners: CornerPiece[] = new Array(8);
    const seenCornerIds = new Set<number>();

    for (const slot of cornerSlots) {
      const colors = slot.facelets.map((fl) => net[fl.face]?.[fl.r]?.[fl.c]?.color || '');
      const pieceFaces = colors.map((col) => colorToFaceName(col));

      if (pieceFaces.some((f) => !f)) {
        errors.push(
          isBg
            ? `Ъгълът ${slot.name} съдържа неразпознати или празни цветове.`
            : `Corner slot ${slot.name} has unidentified colors`,
        );
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: pieceFaces.filter(Boolean) as FaceName[],
          colors,
          reason: isBg ? 'Неразпознати или липсващи цветове' : 'Unidentified or missing colors',
        });
        continue;
      }

      const f0 = pieceFaces[0]!;
      const f1 = pieceFaces[1]!;
      const f2 = pieceFaces[2]!;

      if (new Set(pieceFaces).size !== 3) {
        errors.push(
          isBg
            ? `Ъгълът ${slot.name} съдържа повтарящи се цветове: [${f0}, ${f1}, ${f2}].`
            : `Slot ${slot.name} contains duplicate sticker colors: [${f0}, ${f1}, ${f2}]`,
        );
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: [f0, f1, f2],
          colors,
          reason: isBg
            ? 'Физически ъгъл трябва да има 3 различни цвята'
            : 'A physical corner piece must have 3 distinct face colors',
        });
        continue;
      }

      // Find matching corner in INITIAL_CORNERS
      const matched = INITIAL_CORNERS.find((ic) => {
        const s = new Set(ic.faces);
        return s.has(f0) && s.has(f1) && s.has(f2);
      });

      if (!matched) {
        errors.push(
          isBg
            ? `Ъгълът ${slot.name} има невъзможна комбинация от цветове: [${f0}, ${f1}, ${f2}].`
            : `Slot ${slot.name} contains impossible corner colors: [${f0}, ${f1}, ${f2}]`,
        );
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: [f0, f1, f2],
          colors,
          reason: isBg
            ? 'Не съществува физическо ъглово парче с тези цветове'
            : 'No physical corner piece has this set of faces',
        });
        continue;
      }

      const refFaces = CORNER_ORIENTED_FACES[matched.id];
      const primaryFaceIdx = pieceFaces.indexOf(refFaces[0]);
      if (
        primaryFaceIdx < 0 ||
        pieceFaces[(primaryFaceIdx + 1) % 3] !== refFaces[1] ||
        pieceFaces[(primaryFaceIdx + 2) % 3] !== refFaces[2]
      ) {
        errors.push(
          isBg
            ? `Ъгълът ${slot.name} е с огледална (невъзможна) подредба: [${f0}, ${f1}, ${f2}].`
            : `Slot ${slot.name} has impossible mirror corner order: [${f0}, ${f1}, ${f2}]`,
        );
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: [f0, f1, f2],
          colors,
          reason: isBg
            ? `Огледална / физически невъзможна ориентация за ${matched.name} (разменени са два стикера на ъгъла)`
            : `Mirrored / physically impossible corner orientation for ${matched.name} (two stickers on this corner are swapped)`,
        });
        continue;
      }

      if (seenCornerIds.has(matched.id)) {
        errors.push(
          isBg
            ? `Дублиран ъгъл ${matched.name} на позиция ${slot.name}.`
            : `Duplicate corner piece ${matched.name} found at slot ${slot.name}`,
        );
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: [f0, f1, f2],
          colors,
          reason: isBg
            ? `Дублирано парче: ${matched.name} вече присъства на друго място`
            : `Duplicate piece: ${matched.name} already placed elsewhere`,
        });
      }
      seenCornerIds.add(matched.id);

      const orientation = primaryFaceIdx;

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
        errors.push(
          isBg
            ? `Ръбът ${slot.name} съдържа неразпознати или празни цветове.`
            : `Edge slot ${slot.name} has unidentified colors`,
        );
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: pieceFaces.filter(Boolean) as FaceName[],
          colors,
          reason: isBg ? 'Неразпознати или липсващи цветове' : 'Unidentified or missing colors',
        });
        continue;
      }

      const f0 = pieceFaces[0]!;
      const f1 = pieceFaces[1]!;

      if (f0 === f1) {
        errors.push(
          isBg
            ? `Ръбът ${slot.name} съдържа един и същи цвят два пъти: [${f0}, ${f1}].`
            : `Slot ${slot.name} contains duplicate edge sticker color: [${f0}, ${f1}]`,
        );
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: [f0, f1],
          colors,
          reason: isBg
            ? 'Физическият ръб трябва да има 2 различни цвята'
            : 'A physical edge piece must have 2 distinct face colors',
        });
        continue;
      }

      // Find matching edge in INITIAL_EDGES
      const matched = INITIAL_EDGES.find((ie) => {
        const s = new Set(ie.faces);
        return s.has(f0) && s.has(f1);
      });

      if (!matched) {
        errors.push(
          isBg
            ? `Ръбът ${slot.name} има невъзможна комбинация от цветове: [${f0}, ${f1}].`
            : `Slot ${slot.name} contains impossible edge colors: [${f0}, ${f1}]`,
        );
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: [f0, f1],
          colors,
          reason: isBg
            ? 'Не съществува физически ръб с тези цветове (напр. срещуположни стени)'
            : 'No physical edge piece has this pair of faces (e.g. opposite faces)',
        });
        continue;
      }

      if (seenEdgeIds.has(matched.id)) {
        errors.push(
          isBg
            ? `Дублиран ръб ${matched.name} на позиция ${slot.name}.`
            : `Duplicate edge piece ${matched.name} found at slot ${slot.name}`,
        );
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: [f0, f1],
          colors,
          reason: isBg
            ? `Дублирано парче: ${matched.name} вече присъства на друго място`
            : `Duplicate piece: ${matched.name} already placed elsewhere`,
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
    nameBg: 'Пълна група на Рубик',
    formula: '\\mathcal{G} = \\langle U, D, L, R, F, B \\rangle',
    generators: ['U', 'D', 'L', 'R', 'F', 'B'],
    description: "The complete group of legal Rubik's Cube operations, order ~ 4.33 × 10¹⁹.",
    descriptionBg: 'Пълната група от позволени операции върху Кубчето на Рубик, ред ~ 4.33 × 10¹⁹.',
    orderApprox: '43,252,003,274,489,856,000',
  },
  {
    id: 'two_gen',
    name: 'Two-Generator Subgroup ⟨R, U⟩',
    nameBg: 'Двугенераторна подгрупа ⟨R, U⟩',
    formula: '\\langle R, U \\rangle',
    generators: ['R', 'U'],
    description:
      'Subgroup generated by turning only the Right and Up faces. Transitive on 6 corners and 7 edges.',
    descriptionBg:
      'Породена само от завъртания на дясната и горната стена. Транзитивна върху 6 върха и 7 ръба.',
    orderApprox: '73,483,200',
  },
  {
    id: 'slice',
    name: 'Slice Subgroup ⟨M, E, S⟩',
    nameBg: 'Слойна подгрупа (Слайсове) ⟨M, E, S⟩',
    formula: '\\langle M, E, S \\rangle',
    generators: ['M', 'E', 'S'],
    description:
      'Fixes all 8 corners completely while acting transitively on edges! Corners are invariant.',
    descriptionBg:
      'Фиксира напълно всички 8 върха, като действа транзитивно върху ръбовете! Върховете са инвариантни.',
    orderApprox: '768',
  },
  {
    id: 'squares',
    name: 'Squares / Half-Turn Subgroup ⟨R², L², U², D², F², B²⟩',
    nameBg: 'Подгрупа на полузавъртанията ⟨R², L², U², D², F², B²⟩',
    formula: '\\langle R^2, L^2, U^2, D^2, F^2, B^2 \\rangle',
    generators: ['R2', 'L2', 'U2', 'D2', 'F2', 'B2'],
    description:
      'Thistlethwaite G₃ subgroup. Every piece stays within its bipartite set. Generates checkerboard patterns.',
    descriptionBg:
      'Подгрупа G₃ на Тистлетуейт. Всяко парче остава в своето двуделно подмножество. Поражда шахматни шарки.',
    orderApprox: '663,552',
  },
  {
    id: 'klein4',
    name: 'Klein 4-Group ⟨R², U²⟩',
    nameBg: 'Четворна група на Клайн ⟨R², U²⟩',
    formula: '\\langle R^2, U^2 \\rangle',
    generators: ['R2', 'U2'],
    description: 'Abelian/dihedral mini-subgroup acting on a small closed orbit of 4 pieces.',
    descriptionBg:
      'Абелева/диедрална мини-подгрупа, действаща върху малка затворена орбита от 4 парчета.',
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
    description:
      'Every single one of the 12 edges is flipped in place; all corners and centers fixed.',
    descriptionBg:
      'Всеки един от 12-те ръба е обърнат на място; всички върхове и центрове са фиксирани.',
    groupNote:
      'The Superflip is in the center of the Rubik group Z(G)! It commutes with every element in G: g · Superflip = Superflip · g.',
    groupNoteBg:
      'Суперфлипът лежи в центъра на групата на Рубик Z(G)! Той комутира с всеки елемент от G: g · Superflip = Superflip · g.',
  },
  {
    id: 'checkerboard',
    name: 'Checkerboard Pattern',
    nameBg: 'Шахматна дъска',
    category: 'Center / Symmetry',
    alg: 'R2 L2 U2 D2 F2 B2',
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
    alg: 'R U',
    order: 105,
    description: 'Repeatedly applying R U requires exactly 105 repetitions to return to identity!',
    descriptionBg:
      'Многократното прилагане на R U изисква точно 105 повторения за връщане към идентитета!',
    groupNote:
      'ord(R U) = lcm(corner cycle 7 * 3, edge cycle 5) = 105. Demonstrates the Orbit-Stabilizer theorem.',
    groupNoteBg:
      'ord(R U) = НОК(цикъл на върхове 7 * 3, цикъл на ръбове 5) = 105. Демонстрира теоремата за орбитата и стабилизатора.',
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
    subtitle: '4 white edges around the yellow center',
    subtitleBg: '4 бели ръба около жълтия център',
    goal: 'Place all 4 white edges around the yellow center. Corners do not matter yet.',
    goalBg: 'Съберете 4-те бели ръба около жълтия център. Ъглите още нямат значение.',
    algorithm: "L'",
    algorithmName: 'Daisy Petal Insertion (1–2 Moves)',
    algorithmNameBg: 'Качване на венчелистчетата (1–2 хода)',
    setupAlgorithm: "L'",
    mathExplanation:
      "Orbit placement onto the U-face petal subset using single quarter or half turns (generators L', R, F, F2) before any cross edges are locked at D.",
    mathExplanationBg:
      "Преместване на 4-те бели ръба в орбитата на горния слой U чрез директни 90° и 180° завъртания (генератори L', R, F, F2), докато долният слой все още е свободен.",
    tips: 'Turn the top layer (U) first if the target top slot already has a white edge.',
    tipsBg:
      'Ако горе вече има бял ръб, завъртете първо горния слой (U), за да освободите празно място.',
    cases: [
      {
        id: 'daisy_left_mid',
        name: 'Front-Left',
        nameBg: 'Отпред вляво',
        badge: 'Case 1 · 1 Move',
        badgeBg: 'Случай 1 · 1 ход',
        when: 'White edge at middle-left of Front.',
        whenBg: 'Бял ръб в средата вляво отпред.',
        actionSummary: 'Lift Left slice up.',
        actionSummaryBg: 'Вдигнете левия слой нагоре.',
        description: 'Lift the middle-left front edge straight to Top.',
        descriptionBg: 'Ляв преден ръб се качва директно горе.',
        algorithm: "L'",
        setupMoves: "L'",
      },
      {
        id: 'daisy_right_mid',
        name: 'Front-Right',
        nameBg: 'Отпред вдясно',
        badge: 'Case 2 · 1 Move',
        badgeBg: 'Случай 2 · 1 ход',
        when: 'White edge at middle-right of Front.',
        whenBg: 'Бял ръб в средата вдясно отпред.',
        actionSummary: 'Lift Right slice up.',
        actionSummaryBg: 'Вдигнете десния слой нагоре.',
        description: 'Lift the middle-right front edge straight to Top.',
        descriptionBg: 'Десен преден ръб се качва директно горе.',
        algorithm: 'R',
        setupMoves: 'R',
      },
      {
        id: 'daisy_top_front',
        name: 'Front-Top Flipped',
        nameBg: 'Горе отпред (обърнат)',
        badge: 'Case 3 · 2 Moves',
        badgeBg: 'Случай 3 · 2 хода',
        when: 'White edge at top-middle of Front.',
        whenBg: 'Бял ръб горе посредата отпред.',
        actionSummary: 'Turn Front clockwise, then lift Right.',
        actionSummaryBg: 'Завъртете отпред по часовника, после вдигнете отдясно.',
        description: 'Shift the flipped top edge sideways, then lift Right up.',
        descriptionBg: 'Преместете обърнатия ръб вдясно и го качете нагоре.',
        algorithm: 'F R',
        setupMoves: "R F'",
      },
      {
        id: 'daisy_bottom_front',
        name: 'Front-Bottom',
        nameBg: 'Долу отпред',
        badge: 'Case 4 · 2 Moves',
        badgeBg: 'Случай 4 · 2 хода',
        when: 'White edge at bottom-middle of Front.',
        whenBg: 'Бял ръб долу посредата отпред.',
        actionSummary: 'Turn Front counter-clockwise, then lift Right.',
        actionSummaryBg: 'Завъртете отпред обратно, после вдигнете отдясно.',
        description: 'Move the bottom-front edge right, then lift Right up.',
        descriptionBg: 'Преместете долния ръб вдясно и го качете нагоре.',
        algorithm: "F' R",
        setupMoves: 'R F',
      },
      {
        id: 'daisy_underneath',
        name: 'Bottom Face',
        nameBg: 'Отдолу',
        badge: 'Case 5 · 180°',
        badgeBg: 'Случай 5 · 180°',
        when: 'White edge faces down on Bottom.',
        whenBg: 'Бял ръб сочи надолу на дъното.',
        actionSummary: 'Rotate Front face 180°.',
        actionSummaryBg: 'Завъртете предната страна на 180°.',
        description: 'Half turn on Front flips a bottom white edge straight to Top.',
        descriptionBg: 'Двойно завъртане на предната страна качва долния бял ръб право горе.',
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
    subtitle: 'Rotate top layer (U) to match center, then drop 180°',
    subtitleBg: 'Завъртете горния слой (U) до съвпадане и свалете 180°',
    goal: 'Rotate U until each top white petal matches its side center, then turn that face 180° down.',
    goalBg:
      'Завъртете горния слой (U), докато горният ръб съвпадне с предния център, и го свалете на 180°.',
    algorithm: 'F2',
    algorithmName: 'Align Top (U) & Drop 180°',
    algorithmNameBg: 'Напасване с U и сваляне (180°)',
    setupAlgorithm: 'F2',
    mathExplanation:
      'Conjugated coset alignment using U-layer turns followed by 180° half-turns (F2, R2, B2, L2) onto the bottom white face D.',
    mathExplanationBg:
      'Подравняване на венчелистчетата от маргаритката чрез завъртания на горния слой U и сваляне на 180° (F2, R2, B2, L2) към долния слой D.',
    tips: 'Rotate U until the front petal side sticker matches the center below it, then turn that face 180°.',
    tipsBg:
      'Въртете горния слой (U), докато цветът отпред съвпадне с центъра под него, после завъртете стената на 180°.',
    cases: [
      {
        id: 'daisy',
        name: 'Match with U & Drop 180°',
        nameBg: 'Напасване с U и сваляне',
        badge: '180°',
        badgeBg: '180°',
        when: 'Top white edge matches Front center after turning U.',
        whenBg: 'Горният бял ръб съвпада с предния център след завъртане на U.',
        actionSummary: 'Turn Front 180° down to Bottom.',
        actionSummaryBg: 'Завъртете предната страна на 180° надолу.',
        description: 'Align the top edge color with the front center using U, then turn 180° down.',
        descriptionBg: 'Напаснете цвета с U и свалете на 180° в долния кръст.',
        algorithm: 'F2',
        setupMoves: 'F2',
      },
    ],
  },
  {
    stepNumber: 3,
    id: 'first_layer_corners',
    title: 'White Corners (First Layer)',
    titleBg: 'Бели Върхове (Бялата стена)',
    subtitle: 'Insert all 4 white corners with Left / Right Triggers',
    subtitleBg: 'Поставяне на 4-те бели ъгъла с ляв и десен тригер',
    goal: 'Insert all 4 white corners into the bottom layer so every side matches its center.',
    goalBg:
      'Свалете 4-те бели ъгъла в долния слой, докато цялата бяла стена и долните странични редове са готови.',
    algorithm: "R U R'",
    algorithmName: 'Left & Right Triggers',
    algorithmNameBg: 'Ляв и десен тригер',
    setupAlgorithm: "R U' R'",
    mathExplanation:
      "The 3-move triggers [L', U', L] and [R, U, R'] insert corner pieces from top U into DFL/DFR while keeping the entire white cross on D invariant.",
    mathExplanationBg:
      "3-ходовите тригери L' U' L и R U R' поставят белите ъгли от горния слой в долните позиции DFL/DFR, запазвайки целия бял кръст на D непокътнат.",
    tips: 'Align a top white corner over its target slot with U, then match Case 1–3; if stuck in the bottom layer, lift it out with Case 4.',
    tipsBg:
      'Подравнете горния бял ъгъл над целевото място с U и приложете Случай 1–3; ако е заклещен долу, изведете го със Случай 4.',
    cases: [
      {
        id: 'white_top_left',
        name: 'Top-Left Match',
        nameBg: 'Съвпада горе-вляво',
        badge: 'Case 1 · Left Trigger',
        badgeBg: 'Случай 1 · Ляв',
        when: 'Top-left sticker on Front matches Front center (White faces Left).',
        whenBg: 'Горният ляв стикер отпред съвпада с центъра (бялото сочи наляво).',
        actionSummary: 'Perform a Left Trigger.',
        actionSummaryBg: 'Изпълнете ляв тригер.',
        description: 'Top-left matches Front center: slide corner down with Left Trigger.',
        descriptionBg: 'Когато съвпада горе-вляво отпред, вмъкнете с ляв тригер.',
        algorithm: "L' U' L",
        setupMoves: "L' U L",
      },
      {
        id: 'white_right',
        name: 'Top-Right Match',
        nameBg: 'Съвпада горе-вдясно',
        badge: 'Case 2 · Right Trigger',
        badgeBg: 'Случай 2 · Десен',
        when: 'Top-right sticker on Front matches Front center (White faces Right).',
        whenBg: 'Горният десен стикер отпред съвпада с центъра (бялото сочи надясно).',
        actionSummary: 'Perform a Right Trigger.',
        actionSummaryBg: 'Изпълнете десен тригер.',
        description: 'Top-right matches Front center: slide corner down with Right Trigger.',
        descriptionBg: 'Когато съвпада горе-вдясно отпред, вмъкнете с десен тригер.',
        algorithm: "R U R'",
        setupMoves: "R U' R'",
      },
      {
        id: 'white_up',
        name: 'White Facing Up',
        nameBg: 'Бялото сочи нагоре',
        badge: 'Case 3 · Flip & Insert',
        badgeBg: 'Случай 3 · Отгоре',
        when: 'White sticker sits on Top between the matching corner centers.',
        whenBg: 'Белият стикер на горния ъгъл гледа право нагоре.',
        actionSummary: "Flip white outside (2× Right Trigger / R U2 R') and insert down.",
        actionSummaryBg: 'Обръща бялото навън (като 2× десен тригер) и го слага долу.',
        description: 'Flip a top-facing white corner out and drop it cleanly into the bottom slot.',
        descriptionBg: 'Обръща сочещия нагоре бял ъгъл навън и го вкарва в долния слой.',
        algorithm: "R U2 R' U' R U R'",
        setupMoves: "R U' R' U R U2 R'",
      },
      {
        id: 'white_bottom',
        name: 'In Bottom Layer',
        nameBg: 'В долния слой',
        badge: 'Case 4 · Lift Out',
        badgeBg: 'Случай 4 · Извеждане',
        when: 'White corner sits in bottom-right facing any wrong direction.',
        whenBg: 'Белият ъгъл е долу-вдясно в грешна посока или на грешно място.',
        actionSummary: 'Right Trigger lifts it to Top layer, then use Case 1–3.',
        actionSummaryBg: 'Десен тригер го качва горе, после приложете Случай 1–3.',
        description: 'Perform Right Trigger at bottom-right to lift the corner into the top layer.',
        descriptionBg: 'Десен тригер извежда долния десен ъгъл в горния слой.',
        algorithm: "R U R'",
        setupMoves: "R U R' U' R U R' U' R U R' U' R U R' U'",
      },
    ],
  },
  {
    stepNumber: 4,
    id: 'second_layer_edges',
    title: 'Second Layer (Middle Edges)',
    titleBg: 'Втори Слой (Средни Ръбове)',
    subtitle: 'Place the 4 middle-layer edges using Left/Right triggers',
    subtitleBg: 'Поставяне на 4-те средни ръба с ляв и десен тригер',
    goal: 'Insert all 4 non-yellow middle edges into their slots while keeping the white bottom layer solved.',
    goalBg:
      'Поставете 4-те средни ръба без жълто на местата им, без да разваляте белия долен слой.',
    algorithm: "U' L' U' L U F U F'",
    algorithmName: 'Middle Edge Triggers (Move Left / Right)',
    algorithmNameBg: 'Вмъкване на среден ръб с тригери',
    setupAlgorithm: "F U' F' U' L' U L U",
    mathExplanation:
      'Conjugated left/right trigger sequences act inside Stab_G(Layer 1), moving an edge from U into FL or FR while leaving the entire solved first layer invariant.',
    mathExplanationBg:
      'Комбинацията от два тригера на съседни стени действа в стабилизатора Stab_G(Слой 1) — вмъква ръб от горния слой в средния, оставяйки целия първи слой непроменен.',
    tips: 'Line up the edge above its matching center. Notice that the active trigger face changes after the first half!',
    tipsBg:
      'Завъртете горния слой, докато ръбът съвпадне с предния център. Обърнете внимание, че след първия тригер довършвате на съседната стена!',
    cases: [
      {
        id: 'insert_left',
        name: 'Move Left',
        nameBg: 'Вмъкване наляво',
        badge: 'Move Left',
        badgeBg: 'Случай 1 · Наляво',
        when: 'Front sticker matches center; TOP sticker matches LEFT center.',
        whenBg: 'Предният стикер съвпада с центъра, а горният — с ЛЕВИЯ център.',
        actionSummary: 'Push right → Left Trigger → turn top → Right Trigger on Left face.',
        actionSummaryBg: 'Бутнете надясно → Ляв тригер → Десен тригер на лявата стена.',
        description:
          'Moves the top-front edge down to the left of the center using a Left Trigger followed by a Right Trigger on the left face.',
        descriptionBg:
          'Сваля горния ръб в предно-левия среден слот чрез ляв тригер отпред и десен тригер на лявата стена.',
        algorithm: "U' L' U' L U F U F'",
        setupMoves: "F U' F' U' L' U L U",
      },
      {
        id: 'insert_right',
        name: 'Move Right',
        nameBg: 'Вмъкване надясно',
        badge: 'Move Right',
        badgeBg: 'Случай 2 · Надясно',
        when: 'Front sticker matches center; TOP sticker matches RIGHT center.',
        whenBg: 'Предният стикер съвпада с центъра, а горният — с ДЕСНИЯ център.',
        actionSummary: 'Push left → Right Trigger → turn top → Left Trigger on Right face.',
        actionSummaryBg: 'Бутнете наляво → Десен тригер → Ляв тригер на дясната стена.',
        description:
          'Moves the top-front edge down to the right of the center using a Right Trigger followed by a Left Trigger on the right face.',
        descriptionBg:
          'Сваля горния ръб в предно-десния среден слот чрез десен тригер отпред и ляв тригер на дясната стена.',
        algorithm: "U R U R' U' F' U' F",
        setupMoves: "F' U F U R U' R' U'",
      },
      {
        id: 'stuck_middle',
        name: 'Solving Note (Swap Out)',
        nameBg: 'Бележка · Изваждане на ръб',
        badge: 'Solving Note',
        badgeBg: 'Бележка · Размяна',
        when: 'No non-yellow edges on top, but the middle layer is not complete.',
        whenBg: 'Горе има само жълти ръбове, но средният слой не е завършен.',
        actionSummary: 'Swap a top yellow edge into the wrong slot to free the stuck edge.',
        actionSummaryBg: 'Вмъкнете горен жълт ръб в грешния слот, за да извадите ръба горе.',
        description:
          'Applies Move Right over a top yellow edge to swap it with a misplaced middle edge and lift it to the top layer.',
        descriptionBg:
          'Изпълнява „Вмъкване надясно“ над грешния слот, за да качи заклещения ръб на горния слой.',
        algorithm: "U R U R' U' F' U' F",
        setupMoves: "F' U F U R U' R' U'",
      },
    ],
  },
  {
    stepNumber: 5,
    id: 'yellow_cross',
    title: 'Top Yellow Cross',
    titleBg: 'Горен Жълт Кръст',
    subtitle: 'Form the yellow cross on top (U)',
    subtitleBg: 'Образуване на жълт кръст на горната стена (U)',
    goal: 'Orient all 4 yellow top edges around the yellow center to form the yellow cross. Side colors and corners do not matter yet.',
    goalBg:
      'Ориентирайте 4-те жълти ръба около жълтия център, за да получите жълт кръст (Точка → L-форма → Линия → Кръст). Страничните цветове и ъглите още нямат значение.',
    algorithm: "F R U R' U' F'",
    algorithmName: "Front · Right Trigger (R U R') · U' F'",
    algorithmNameBg: "Предна стена · Десен тригер (R U R') · U' F'",
    setupAlgorithm: "F U R U' R' F'",
    mathExplanation:
      'Conjugating F with [R, U] flips two top edges per execution while keeping all first two layers (F2L) invariant and conserving the edge-flip parity Σ flip ≡ 0 (mod 2).',
    mathExplanationBg:
      'Последователността завърта предната стена, прилага десен тригер и затваря, обръщайки точно 2 горни ръба без да променя долните два слоя (Σ flip ≡ 0 mod 2).',
    tips: "Make sure the correct front face is facing you (or turn U) before running the algorithm: L-shape at 9 & 12 o'clock, Line horizontally.",
    tipsBg:
      'Уверете се, че гледате правилната предна стена (или подравнете с U): L-формата трябва да е на 9 и 12 часа, а линията — хоризонтално.',
    cases: [
      {
        id: 'dot',
        name: 'Dot (Center Only)',
        nameBg: 'Точка (Само център)',
        badge: 'Case 1 · Dot',
        badgeBg: 'Случай 1 · Точка',
        when: 'Only the yellow center is facing Up (none of the 4 top edges are yellow).',
        whenBg: 'На горната стена свети само жълтият център (0 жълти ръба горе).',
        actionSummary: 'Execute once from any front face → forms an L-shape.',
        actionSummaryBg: 'Изпълнете веднъж от произволна стена → става L-форма.',
        description:
          "Performs F + Right Trigger (R U R') + U' F' from any front face to turn the dot into an L-shape.",
        descriptionBg: 'Прилага алгоритъма от произволна стена, за да превърне точката в L-форма.',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' U R U' R' F' U2 F U R U' R' F'",
      },
      {
        id: 'l_shape',
        name: "L-Shape (9 & 12 o'clock)",
        nameBg: 'L-форма (9 и 12 ч.)',
        badge: 'Case 2 · L-Shape',
        badgeBg: 'Случай 2 · L-форма',
        when: "Two adjacent yellow edges face Up at 9 and 12 o'clock (left & back).",
        whenBg: 'Два съседни жълти ръба сочат нагоре на 9 и 12 часа (отляво и отзад).',
        actionSummary: 'Run once → forms Horizontal Line (repeat once more for Cross).',
        actionSummaryBg: 'Изпълнете веднъж → става Линия (след още веднъж → Кръст).',
        description:
          "With the L-shape in the top-left (9 and 12 o'clock), execute once to form a horizontal line, then repeat for Cross.",
        descriptionBg:
          'При L-форма на 9 и 12 часа изпълнете алгоритъма — преминава в хоризонтална линия, а при повторно изпълнение в кръст.',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' U R U' R' F'",
      },
      {
        id: 'horizontal_line',
        name: 'Horizontal Line',
        nameBg: 'Хоризонтална линия',
        badge: 'Case 3 · Line',
        badgeBg: 'Случай 3 · Линия',
        when: 'Two opposite yellow edges form a horizontal line left-to-right across center.',
        whenBg: 'Два срещуположни жълти ръба образуват хоризонтална линия отляво надясно.',
        actionSummary: 'Run once while holding the bar horizontally → Yellow Cross!',
        actionSummaryBg: 'Дръжте хоризонтално и изпълнете веднъж → Готов Жълт Кръст!',
        description:
          "Hold the horizontal bar left-to-right and run F + Right Trigger (R U R') + U' F' once to finish the Yellow Cross.",
        descriptionBg:
          'Дръжте линията хоризонтално и изпълнете веднъж алгоритъма за готов жълт кръст.',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' F'",
      },
    ],
  },
  {
    stepNumber: 6,
    id: 'yellow_face',
    title: 'The Yellow Face',
    titleBg: 'Жълто Лице',
    subtitle: 'Orient all 4 top corners to make the entire UP face yellow',
    subtitleBg: 'Нареждане на цялата горна стена (U) в жълто',
    goal: 'Keep the yellow cross intact and orient the 4 top corners with Sune until the entire top face is yellow. You may see the same case twice in a row — keep going until the yellow face appears!',
    goalBg:
      'Запазете жълтия кръст и ориентирайте 4-те горни ъгъла, докато цялата горна стена стане жълта. Случаите не се редуват линейно — продължавайте до появата на жълтото лице.',
    algorithm: "R U R' U R U2 R'",
    algorithmName: "Sune · Right Trigger (R U R') + U R U2 R'",
    algorithmNameBg: "Рибка (Sune) · Десен тригер (R U R') + U R U2 R'",
    setupAlgorithm: "R U2 R' U' R U' R'",
    mathExplanation:
      'Sune twists 3 top corners cleanly inside Stab_G(F2L) while preserving all 4 top cross edge orientations. Since corner twist sum Σ twist ≡ 0 (mod 3), repeating Sune from the front-left corner reference always completes the yellow face.',
    mathExplanationBg:
      'Алгоритъмът Sune завърта 3 горни ъгъла в стабилизатора Stab_G(F2L), без да разваля горния кръст или долните два слоя (Σ twist ≡ 0 mod 3).',
    tips: 'Always focus on the front-left top corner (closest to you on the left): 0 corners → yellow facing Left; 1 corner → yellow on UP; 2 corners → yellow on front top-left.',
    tipsBg:
      'Следете най-близкия до Вас преден-ляв ъгъл: при 0 ъгъла — жълтото сочи наляво; при 1 — е отгоре; при 2 — е горе-вляво на предната стена.',
    cases: [
      {
        id: 'no_corners_yellow',
        name: 'No Corner Pieces in Position',
        nameBg: '0 жълти ъгъла горе',
        badge: '0 Corners',
        badgeBg: 'Случай 1 · 0 ъгъла',
        when: 'None of the 4 corners are yellow on UP; yellow tile faces out on the left corner.',
        whenBg:
          'Нито един жълт ъгъл горе — жълтият стикер на предния-ляв ъгъл сочи наляво (навън).',
        actionSummary: 'Orient with U so left corner yellow faces out left → run algorithm.',
        actionSummaryBg: 'Жълтото от предния-ляв ъгъл да сочи наляво → изпълнете алгоритъма.',
        description:
          "With 0 yellow corners on top and the front-left corner's yellow tile facing out to the left, perform R U R' U R U2 R'.",
        descriptionBg:
          'При 0 жълти ъгъла горе и жълт стикер на предния-ляв ъгъл, сочещ навън наляво, приложете алгоритъма.',
        algorithm: "R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U R' U' R U' R'",
      },
      {
        id: 'one_corner_yellow',
        name: 'One Corner Piece in Position',
        nameBg: '1 жълт ъгъл горе',
        badge: '1 Corner',
        badgeBg: 'Случай 2 · 1 ъгъл',
        when: 'Exactly 1 yellow corner on UP; place it on the bottom-left of the UP face.',
        whenBg: 'Точно 1 жълт ъгъл горе — поставете го долу-вляво на горната стена.',
        actionSummary:
          'Put the single yellow corner bottom-left → run algorithm (repeats if needed).',
        actionSummaryBg: 'Сложете жълтия ъгъл долу-вляво → изпълнете алгоритъма.',
        description:
          "Align the single yellow corner at bottom-left of the UP face and execute R U R' U R U2 R' until the yellow face appears.",
        descriptionBg:
          'Подравнете единия жълт ъгъл долу-вляво на горната стена и изпълнете алгоритъма до поява на жълтото лице.',
        algorithm: "R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U' R'",
      },
      {
        id: 'two_corners_yellow',
        name: 'Two Corner Pieces in Position',
        nameBg: '2 жълти ъгъла горе',
        badge: '2 Corners',
        badgeBg: 'Случай 3 · 2 ъгъла',
        when: 'Any 2 yellow corners on UP; hold cube with yellow tile on top-left of front face.',
        whenBg: '2 жълти ъгъла горе (съседни или диагонални) — жълтото да е горе-вляво отпред.',
        actionSummary: 'Put yellow tile on top-left of front face → run algorithm → continue.',
        actionSummaryBg: 'Жълтият стикер да е горе-вляво на предната стена → приложете алгоритъма.',
        description:
          "Regardless of which 2 corners face Up, align so the front-left corner's yellow sticker is on top-left of the front face, then run R U R' U R U2 R'.",
        descriptionBg:
          'Независимо кои 2 ъгъла са горе, подравнете така, че жълтото да е горе-вляво на предната стена, и приложете алгоритъма.',
        algorithm: "R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U R' U' R U R' U' R U' R' U2",
      },
    ],
  },
  {
    stepNumber: 7,
    id: 'position_yellow_corners',
    title: 'Position Yellow Corners',
    titleBg: 'Позициониране на Жълтите Ъгли',
    subtitle: 'Align all 4 top corners into their matching faces',
    subtitleBg: 'Поставяне на 4-те жълти ъгъла на правилните им места',
    goal: "Position all 4 top yellow corners cleanly while keeping the yellow top face and F2L solved: run L' U R U' L U R', then restore the yellow face with Sune (R U R' U R U2 R').",
    goalBg:
      "Поставете 4-те жълти ъгъла по местата им при готово жълто лице: първо L' U R U' L U R', след това върнете жълтата стена със Sune (R U R' U R U2 R').",
    algorithm: "L' U R U' L U R' R U R' U R U2 R'",
    algorithmName: "Corner Swap (L' U R U' L U R' + Sune)",
    algorithmNameBg: "Размяна на ъгли (L' U R U' L U R' + Sune)",
    setupAlgorithm: "R U2 R' U' R U2 L' U R' U' L",
    mathExplanation:
      "Composing the 7-move Niklas prefix L' U R U' L U R' with Sune (R U R' U R U2 R') keeps the two left corners fixed and swaps the two right corners while restoring full yellow face orientation and F2L.",
    mathExplanationBg:
      "Комбинацията от L' U R U' L U R' и Sune оставя двата леви ъгъла неподвижни и разменя двата десни, възстановявайки жълтата горна стена и долните два слоя.",
    tips: "Don't be alarmed after the first 7 moves when only 1 yellow corner faces Up — the second half (Sune) brings back the full yellow face!",
    tipsBg:
      'Не се притеснявайте, че след първите 7 хода горе остава само 1 жълт ъгъл — втората част (Sune) веднага връща цялото жълто лице!',
    cases: [
      {
        id: 'no_matching_corners',
        name: 'No Matching Corners on Same Face',
        nameBg: 'Без съвпадащи ъгли на една стена',
        badge: 'Case 1 · 0 Matching',
        badgeBg: 'Случай 1 · Без съвпадащи',
        when: 'No side face has two corners of the same color.',
        whenBg: 'Нито една от 4-те странични стени няма два еднакви горни ъгъла.',
        actionSummary: 'Run from any front face → creates 2 matching corners (then use Case 2).',
        actionSummaryBg: 'Изпълнете от коя да е стена → получават се 2 съвпадащи ъгъла.',
        description:
          "Using any face as the front, run L' U R U' L U R' followed by R U R' U R U2 R' to create two matching corners on one face.",
        descriptionBg:
          'Изпълнете формулата от коя да е предна стена, за да получите два съвпадащи ъгъла на една стена.',
        algorithm: "L' U R U' L U R' R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U2 L' U R' U' L U R U2 R' U' R U2 L' U R' U' L",
      },
      {
        id: 'two_matching_corners',
        name: 'Two Matching Corners on Same Face',
        nameBg: '2 съвпадащи ъгъла на една стена',
        badge: 'Case 2 · Hold Left',
        badgeBg: 'Случай 2 · Дръжте отляво',
        when: 'Turn U so the 2 matching corners align with their center and sit on your LEFT.',
        whenBg: 'Подравнете с U двата еднакви ъгъла над центъра им и дръжте тази стена ОТЛЯВО.',
        actionSummary: 'Matching face on Left → run both parts once → all 4 corners align!',
        actionSummaryBg:
          'Съвпадащата стена отляво → изпълнете алгоритъма веднъж → всички 4 ъгъла са готови!',
        description:
          "Line up the two matching corners with their center, hold that face on the left, and perform L' U R U' L U R' + R U R' U R U2 R'.",
        descriptionBg:
          'Напаснете двата съвпадащи ъгъла с техния център отляво и изпълнете двете части на алгоритъма.',
        algorithm: "L' U R U' L U R' R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U2 L' U R' U' L",
      },
    ],
  },
  {
    stepNumber: 8,
    id: 'orient_yellow_corners_solved',
    title: 'Position Yellow Edges (Final Solve!)',
    titleBg: 'Позициониране на Жълтите Ръбове (Финал!)',
    subtitle: 'Finish the cube with the solved face at the back',
    subtitleBg: 'Финално нареждане с готовата стена отзад',
    goal: "Hold the solved face at the BACK and run F2 U L R' F2 L' R U F2 until all 4 top edges line up and the cube is completely solved.",
    goalBg:
      "Дръжте готовата стена ОТЗАД и изпълнете F2 U L R' F2 L' R U F2, докато всички 4 горни ръба съвпаднат и кубчето е изцяло наредено.",
    algorithm: "F2 U L R' F2 L' R U F2",
    algorithmName: "Final Edge Cycle (F2 U L R' F2 L' R U F2)",
    algorithmNameBg: "Финален цикъл на ръбове (F2 U L R' F2 L' R U F2)",
    setupAlgorithm: "F2 U' R' L F2 R L' U' F2",
    mathExplanation:
      'Conjugated edge 3-cycle preserving all 8 corners, F2L, and top face orientation while cycling the remaining 3 top edges around the fixed back face.',
    mathExplanationBg:
      'Конюгиран 3-цикъл на горните ръбове (UF → UL → UR), който запазва задната стена, всички 8 ъгъла и долните два слоя непроменени.',
    tips: "If you don't have a solved face yet, put any face at the back and run the algorithm once to create one!",
    tipsBg:
      'Ако все още нямате напълно готова стена, поставете коя да е стена отзад и изпълнете алгоритъма веднъж — веднага ще получите готова стена.',
    cases: [
      {
        id: 'solved_face_back',
        name: 'Solved Face at the Back',
        nameBg: 'Готова стена отзад',
        badge: 'Case 1 · Solved Back',
        badgeBg: 'Случай 1 · Готова отзад',
        when: 'One side face is completely solved — hold that solved face at the BACK.',
        whenBg:
          'Една странична стена е напълно наредена — завъртете кубчето така, че тя да остане ОТЗАД.',
        actionSummary: 'Keep solved face at the back → run once (or twice) to finish!',
        actionSummaryBg:
          'Готовата стена отзад → изпълнете веднъж (или два пъти) до крайно решение!',
        description:
          "Hold the cube with the solved face at the back and perform F2 U L R' F2 L' R U F2.",
        descriptionBg:
          'Дръжте готовата стена отзад и изпълнете алгоритъма, за да наредите останалите 3 ръба.',
        algorithm: "F2 U L R' F2 L' R U F2",
        setupMoves: "F2 U' R' L F2 R L' U' F2",
      },
      {
        id: 'no_solved_face',
        name: 'No Solved Face Yet',
        nameBg: 'Няма готова стена',
        badge: 'Case 2 · Any Back',
        badgeBg: 'Случай 2 · Без готова стена',
        when: 'None of the 4 side faces are completely solved yet.',
        whenBg: 'Нито една от 4-те странични стени все още не е изцяло наредена.',
        actionSummary: 'Use any face as back and run once → creates a solved face for Case 1.',
        actionSummaryBg: 'Използвайте коя да е стена отзад → появява се готова стена за Случай 1.',
        description:
          'Perform the algorithm once with any face at the back; one face will become completely solved so you can finish with Case 1.',
        descriptionBg:
          'Изпълнете алгоритъма веднъж с произволна стена отзад — след това едната стена ще стане готова.',
        algorithm: "F2 U L R' F2 L' R U F2",
        setupMoves: "F2 U L R' F2 L' R U F2 U' F2 U L R' F2 L' R U F2 U",
      },
    ],
  },
];
