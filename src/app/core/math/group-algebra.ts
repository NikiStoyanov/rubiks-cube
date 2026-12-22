import {
  CenterPiece,
  CornerPiece,
  CubeState,
  EdgePiece,
  FaceName,
  Facelet2D,
  MoveAnalysis,
  Net2DFaces,
  ReconstructionError,
  StandardMove,
} from '../models/cube.models';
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
  readonly cornerCycle: readonly [number, number, number, number];
  readonly cornerDeltaO: readonly [number, number, number, number];
  readonly edgeCycle: readonly [number, number, number, number];
  readonly edgeFlip: readonly [number, number, number, number];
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

const SLICE_CYCLES: Record<'M' | 'E' | 'S', readonly [number, number, number, number]> = {
  M: [0, 8, 10, 2],
  E: [4, 5, 6, 7],
  S: [1, 9, 11, 3],
};

const CENTER_ID_BY_FACE: Record<FaceName, number> = {
  U: 0,
  D: 1,
  F: 2,
  B: 3,
  L: 4,
  R: 5,
};

const coordKey = (x: number, y: number, z: number): string => `${x},${y},${z}`;

const CORNER_SLOT_BY_COORD = new Map<string, number>(
  INITIAL_CORNERS.map((c) => [coordKey(c.homePos.x, c.homePos.y, c.homePos.z), c.id]),
);

const EDGE_SLOT_BY_COORD = new Map<string, number>(
  INITIAL_EDGES.map((e) => [coordKey(e.homePos.x, e.homePos.y, e.homePos.z), e.id]),
);

const FACE_COORDS: Record<FaceName, (r: number, c: number) => { x: number; y: number; z: number }> =
  {
    U: (r, c) => ({ x: c - 1, y: 1, z: r - 1 }),
    D: (r, c) => ({ x: c - 1, y: -1, z: 1 - r }),
    F: (r, c) => ({ x: c - 1, y: 1 - r, z: 1 }),
    B: (r, c) => ({ x: 1 - c, y: 1 - r, z: -1 }),
    L: (r, c) => ({ x: -1, y: 1 - r, z: c - 1 }),
    R: (r, c) => ({ x: 1, y: 1 - r, z: 1 - c }),
  };

const CORNER_SLOTS: readonly {
  readonly slotId: number;
  readonly name: string;
  readonly facelets: readonly { readonly face: FaceName; readonly r: number; readonly c: number }[];
}[] = [
  {
    slotId: 0,
    name: 'UFL',
    facelets: [
      { face: 'U', r: 2, c: 0 },
      { face: 'L', r: 0, c: 2 },
      { face: 'F', r: 0, c: 0 },
    ],
  },
  {
    slotId: 1,
    name: 'UFR',
    facelets: [
      { face: 'U', r: 2, c: 2 },
      { face: 'F', r: 0, c: 2 },
      { face: 'R', r: 0, c: 0 },
    ],
  },
  {
    slotId: 2,
    name: 'UBR',
    facelets: [
      { face: 'U', r: 0, c: 2 },
      { face: 'R', r: 0, c: 2 },
      { face: 'B', r: 0, c: 0 },
    ],
  },
  {
    slotId: 3,
    name: 'UBL',
    facelets: [
      { face: 'U', r: 0, c: 0 },
      { face: 'B', r: 0, c: 2 },
      { face: 'L', r: 0, c: 0 },
    ],
  },
  {
    slotId: 4,
    name: 'DFL',
    facelets: [
      { face: 'D', r: 0, c: 0 },
      { face: 'F', r: 2, c: 0 },
      { face: 'L', r: 2, c: 2 },
    ],
  },
  {
    slotId: 5,
    name: 'DFR',
    facelets: [
      { face: 'D', r: 0, c: 2 },
      { face: 'R', r: 2, c: 0 },
      { face: 'F', r: 2, c: 2 },
    ],
  },
  {
    slotId: 6,
    name: 'DBR',
    facelets: [
      { face: 'D', r: 2, c: 2 },
      { face: 'B', r: 2, c: 0 },
      { face: 'R', r: 2, c: 2 },
    ],
  },
  {
    slotId: 7,
    name: 'DBL',
    facelets: [
      { face: 'D', r: 2, c: 0 },
      { face: 'L', r: 2, c: 0 },
      { face: 'B', r: 2, c: 2 },
    ],
  },
];

const EDGE_SLOTS: readonly {
  readonly slotId: number;
  readonly name: string;
  readonly facelets: readonly { readonly face: FaceName; readonly r: number; readonly c: number }[];
}[] = [
  {
    slotId: 0,
    name: 'UF',
    facelets: [
      { face: 'U', r: 2, c: 1 },
      { face: 'F', r: 0, c: 1 },
    ],
  },
  {
    slotId: 1,
    name: 'UR',
    facelets: [
      { face: 'U', r: 1, c: 2 },
      { face: 'R', r: 0, c: 1 },
    ],
  },
  {
    slotId: 2,
    name: 'UB',
    facelets: [
      { face: 'U', r: 0, c: 1 },
      { face: 'B', r: 0, c: 1 },
    ],
  },
  {
    slotId: 3,
    name: 'UL',
    facelets: [
      { face: 'U', r: 1, c: 0 },
      { face: 'L', r: 0, c: 1 },
    ],
  },
  {
    slotId: 4,
    name: 'FL',
    facelets: [
      { face: 'F', r: 1, c: 0 },
      { face: 'L', r: 1, c: 2 },
    ],
  },
  {
    slotId: 5,
    name: 'FR',
    facelets: [
      { face: 'F', r: 1, c: 2 },
      { face: 'R', r: 1, c: 0 },
    ],
  },
  {
    slotId: 6,
    name: 'BR',
    facelets: [
      { face: 'B', r: 1, c: 0 },
      { face: 'R', r: 1, c: 2 },
    ],
  },
  {
    slotId: 7,
    name: 'BL',
    facelets: [
      { face: 'B', r: 1, c: 2 },
      { face: 'L', r: 1, c: 0 },
    ],
  },
  {
    slotId: 8,
    name: 'DF',
    facelets: [
      { face: 'D', r: 0, c: 1 },
      { face: 'F', r: 2, c: 1 },
    ],
  },
  {
    slotId: 9,
    name: 'DR',
    facelets: [
      { face: 'D', r: 1, c: 2 },
      { face: 'R', r: 2, c: 1 },
    ],
  },
  {
    slotId: 10,
    name: 'DB',
    facelets: [
      { face: 'D', r: 2, c: 1 },
      { face: 'B', r: 2, c: 1 },
    ],
  },
  {
    slotId: 11,
    name: 'DL',
    facelets: [
      { face: 'D', r: 1, c: 0 },
      { face: 'L', r: 2, c: 1 },
    ],
  },
];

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
}

export interface ReconstructionResult {
  success: boolean;
  state?: CubeState;
  errors: ReconstructionError[];
  colorCounts: Record<FaceName, number>;
  isValidColorCount: boolean;
  orbitValidation?: OrbitValidationResult;
  invalidPieces: {
    type: 'corner' | 'edge';
    slotName: string;
    faces: FaceName[];
    colors: string[];
    error: ReconstructionError;
  }[];
}

/**
 * Pure Algebraic Core for Rubik's Group G.
 * Operates exclusively on algebraic structures (permutations, group actions, cosets, invariants).
 */
export class RubikGroupAlgebra {
  /**
   * Factory for creating initial identity state e ∈ G.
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
   * Check if state is equal to identity e (or to another reference state).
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

    const cornerAtPos = new Array<number>(8);
    for (const c of state.corners) cornerAtPos[c.pos] = c.id;

    for (let i = 0; i < 4; i++) {
      const id = cornerAtPos[def.cornerCycle[i]];
      next.corners[id].pos = def.cornerCycle[(i + 1) & 3];
      next.corners[id].orientation = (next.corners[id].orientation + def.cornerDeltaO[i]) % 3;
    }

    const edgeAtPos = new Array<number>(12);
    for (const e of state.edges) edgeAtPos[e.pos] = e.id;

    for (let i = 0; i < 4; i++) {
      const id = edgeAtPos[def.edgeCycle[i]];
      next.edges[id].pos = def.edgeCycle[(i + 1) & 3];
      next.edges[id].orientation = (next.edges[id].orientation + def.edgeFlip[i]) & 1;
    }

    return next;
  }

  private static applySliceCycle(
    state: CubeState,
    edgeCycle: readonly [number, number, number, number],
  ): CubeState {
    const next = RubikGroupAlgebra.cloneState(state);
    const edgeAtPos = new Array<number>(12);
    for (const e of state.edges) edgeAtPos[e.pos] = e.id;

    for (let i = 0; i < 4; i++) {
      const id = edgeAtPos[edgeCycle[i]];
      next.edges[id].pos = edgeCycle[(i + 1) & 3];
      next.edges[id].orientation = (next.edges[id].orientation + 1) & 1;
    }

    return next;
  }

  /**
   * Apply any standard move (face turns or slices) algebraically.
   */
  static applyMove(state: CubeState, move: StandardMove | string): CubeState {
    let s = RubikGroupAlgebra.cloneState(state);
    const cleanMove = move.trim().replace(/[’′`]/g, "'").replace(/²/g, '2');
    if (!/^[UDFBLRMES]['2]?$/i.test(cleanMove)) return s;

    const head = cleanMove[0].toUpperCase();
    const count = cleanMove.includes('2') ? 2 : cleanMove.includes("'") ? 3 : 1;

    if (head === 'M' || head === 'E' || head === 'S') {
      const cycle = SLICE_CYCLES[head];
      for (let i = 0; i < count; i++) s = RubikGroupAlgebra.applySliceCycle(s, cycle);
      return s;
    }

    const face = head as FaceName;
    if (!BASE_TURNS[face]) return s;

    for (let i = 0; i < count; i++) {
      s = RubikGroupAlgebra.applyBaseTurn(s, face);
    }
    return s;
  }

  /**
   * Parse an algorithm string into standard moves.
   */
  static parseAlgorithm(alg: string): StandardMove[] {
    if (!alg) return [];
    const normalized = alg.replace(/[’′`]/g, "'").replace(/²/g, '2');
    const matches = normalized.match(/([UDFBLRMES]['2]?)/gi);
    if (!matches) return [];
    return matches.map((m) => `${m[0].toUpperCase()}${m.slice(1)}` as StandardMove);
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
    return moves
      .slice()
      .reverse()
      .map((m) => {
        if (m.endsWith('2')) return m;
        if (m.endsWith("'")) return m[0] as StandardMove;
        return `${m}'` as StandardMove;
      })
      .join(' ');
  }

  /**
   * Construct group commutator [A, B] = A B A^{-1} B^{-1}.
   */
  static makeCommutator(algoA: string, algoB: string): string {
    const movesA = RubikGroupAlgebra.parseAlgorithm(algoA);
    const movesB = RubikGroupAlgebra.parseAlgorithm(algoB);
    if (movesA.length === 0 || movesB.length === 0) return '';
    const invA = RubikGroupAlgebra.invertAlgorithm(movesA);
    const invB = RubikGroupAlgebra.invertAlgorithm(movesB);
    return `${movesA.join(' ')} ${movesB.join(' ')} ${invA} ${invB}`.trim();
  }

  /**
   * Construct conjugate A B A^{-1}.
   */
  static makeConjugate(setupA: string, opB: string): string {
    const movesA = RubikGroupAlgebra.parseAlgorithm(setupA);
    const movesB = RubikGroupAlgebra.parseAlgorithm(opB);
    if (movesB.length === 0) return '';
    if (movesA.length === 0) return movesB.join(' ');
    const invA = RubikGroupAlgebra.invertAlgorithm(movesA);
    return `${movesA.join(' ')} ${movesB.join(' ')} ${invA}`.trim();
  }

  /**
   * Compute exact element order ord(g) in O(20) directly from cycle lengths and orientation sums.
   */
  static computeElementOrder(algo: string): number {
    const moves = RubikGroupAlgebra.parseAlgorithm(algo);
    if (moves.length === 0) return 1;
    const initial = RubikGroupAlgebra.createIdentityState();
    const after = RubikGroupAlgebra.applyAlgorithm(initial, moves);
    return RubikGroupAlgebra.computeStateOrder(initial, after);
  }

  /**
   * Construct the Permutation object representing the action on corners.
   */
  static getCornerPermutation(beforeState: CubeState, afterState: CubeState): Permutation {
    const cornerAtBefore = new Array<number>(8);
    for (const c of beforeState.corners) cornerAtBefore[c.pos] = c.id;

    const mapping = new Array<number>(8);
    for (let p = 0; p < 8; p++) {
      mapping[p] = afterState.corners[cornerAtBefore[p]].pos;
    }
    return new Permutation(mapping);
  }

  /**
   * Construct the Permutation object representing the action on edges.
   */
  static getEdgePermutation(beforeState: CubeState, afterState: CubeState): Permutation {
    const edgeAtBefore = new Array<number>(12);
    for (const e of beforeState.edges) edgeAtBefore[e.pos] = e.id;

    const mapping = new Array<number>(12);
    for (let p = 0; p < 12; p++) {
      mapping[p] = afterState.edges[edgeAtBefore[p]].pos;
    }
    return new Permutation(mapping);
  }

  /**
   * Compute exact element order of the transformation mapping beforeState -> afterState
   * directly from disjoint cycle lengths and cumulative twists/flips in O(20).
   */
  static computeStateOrder(beforeState: CubeState, afterState: CubeState): number {
    const cornerPerm = RubikGroupAlgebra.getCornerPermutation(beforeState, afterState);
    const edgePerm = RubikGroupAlgebra.getEdgePermutation(beforeState, afterState);

    const cornerAtBefore = new Array<number>(8);
    for (const c of beforeState.corners) cornerAtBefore[c.pos] = c.id;

    const edgeAtBefore = new Array<number>(12);
    for (const e of beforeState.edges) edgeAtBefore[e.pos] = e.id;

    let totalOrder = 1;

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
          (afterState.edges[id].orientation - beforeState.edges[id].orientation + 2) & 1;
        flipSum = (flipSum + deltaF) & 1;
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

    return {
      move: moveName,
      cornerCycles,
      edgeCycles,
      parity: cornerPerm.getParity(),
      order: RubikGroupAlgebra.computeStateOrder(beforeState, afterState),
      fixedCorners,
      fixedEdges,
      affectedCorners,
      affectedEdges,
    };
  }

  // =========================================================================
  // GROUP ACTION & ORBIT-STABILIZER THEOREM
  // =========================================================================

  /**
   * Compute the orbit of a piece under group action H × X → X.
   */
  static computeOrbit(
    pieceType: 'corner' | 'edge',
    pieceIndex: number,
    generators: readonly StandardMove[],
  ): {
    orbitPositions: number[];
    orbitNames: string[];
  } {
    const queue: { state: CubeState; currentPos: number }[] = [];
    const visitedPositions = new Set<number>([pieceIndex]);

    const initialState = RubikGroupAlgebra.createIdentityState();
    queue.push({ state: initialState, currentPos: pieceIndex });

    const maxPositions = pieceType === 'corner' ? 8 : 12;

    while (queue.length > 0 && visitedPositions.size < maxPositions) {
      const { state } = queue.shift()!;

      for (const move of generators) {
        const nextState = RubikGroupAlgebra.applyMove(state, move);
        const nextPos =
          pieceType === 'corner'
            ? nextState.corners[pieceIndex].pos
            : nextState.edges[pieceIndex].pos;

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

    return {
      orbitPositions,
      orbitNames: orbitPositions.map((idx) => labels[idx]),
    };
  }

  /**
   * Stabilizer inspection for a piece: Stab_G(x) = { g ∈ G | g · x = x }.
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

      return { move: m, fixesPos, fixesOrientation };
    });
  }

  // =========================================================================
  // SOLUTION ORBIT & 12 COSETS VALIDATION
  // =========================================================================

  /**
   * Validates whether a state belongs to the solvable Rubik's cube group G (coset 0),
   * or one of the other 11 unreachable cosets ([G_physical : G] = 12).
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
    const cornerTwistSum = cornerTwistRawSum % 3;
    const isCornerTwistValid = cornerTwistSum === 0;

    const edgeFlipRawSum = state.edges.reduce((sum, e) => sum + (((e.orientation % 2) + 2) % 2), 0);
    const edgeFlipSum = edgeFlipRawSum & 1;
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
    e.orientation = (e.orientation + 1) & 1;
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
    const flipSum = next.edges.reduce((s, e) => s + (((e.orientation % 2) + 2) % 2), 0) & 1;
    if (flipSum !== 0) {
      next.edges[0].orientation = (next.edges[0].orientation + 1) & 1;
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

  static createCosetState(
    baseState: CubeState,
    twistMod3: number,
    flipMod2: number,
    parityMismatch: boolean,
  ): CubeState {
    let next = RubikGroupAlgebra.repairToValidOrbit(baseState);
    const t = ((twistMod3 % 3) + 3) % 3;
    const f = ((flipMod2 % 2) + 2) % 2;

    if (t !== 0) next = RubikGroupAlgebra.simulateCornerTwist(next, 0, t);
    if (f !== 0) next = RubikGroupAlgebra.simulateEdgeFlip(next, 0);
    if (parityMismatch) next = RubikGroupAlgebra.simulatePieceSwap(next);
    return next;
  }

  // =========================================================================
  // PURE REACTIVE 2D NET GENERATION & RECONSTRUCTION
  // =========================================================================

  /**
   * Generates the unfolded 2D Net of all 6 faces purely from the algebraic CubeState.
   */
  static compute2DNet(state: CubeState): Net2DFaces {
    const net: Partial<Net2DFaces> = {};

    const cornerAtPos: CornerPiece[] = new Array(8);
    for (const c of state.corners) cornerAtPos[c.pos] = c;

    const edgeAtPos: EdgePiece[] = new Array(12);
    for (const e of state.edges) edgeAtPos[e.pos] = e;

    for (const face of FACE_NAMES) {
      const grid: Facelet2D[][] = [];
      const getCoords = FACE_COORDS[face];

      for (let r = 0; r < 3; r++) {
        const row: Facelet2D[] = [];
        for (let c = 0; c < 3; c++) {
          if (r === 1 && c === 1) {
            row.push({
              face,
              row: r,
              col: c,
              color: FACE_COLORS[face],
              pieceType: 'center',
              pieceId: CENTER_ID_BY_FACE[face],
              name: face,
            });
            continue;
          }

          const coord = getCoords(r, c);
          const key = coordKey(coord.x, coord.y, coord.z);

          if (r === 1 || c === 1) {
            const edgePosIdx = EDGE_SLOT_BY_COORD.get(key) ?? -1;
            const edgePiece = edgePosIdx >= 0 ? edgeAtPos[edgePosIdx] : undefined;
            let color = FACE_COLORS[face];
            let pieceId = 0;
            let name = 'Edge';

            if (edgePiece) {
              pieceId = edgePiece.id;
              name = edgePiece.name;
              const slotFaceIdx = INITIAL_EDGES[edgePosIdx].faces.indexOf(face);
              const pieceFaceIdx = edgePiece.orientation === 0 ? slotFaceIdx : 1 - slotFaceIdx;
              color = FACE_COLORS[edgePiece.faces[pieceFaceIdx]] || FACE_COLORS[face];
            }

            row.push({ face, row: r, col: c, color, pieceType: 'edge', pieceId, name });
          } else {
            const cornerPosIdx = CORNER_SLOT_BY_COORD.get(key) ?? -1;
            const cornerPiece = cornerPosIdx >= 0 ? cornerAtPos[cornerPosIdx] : undefined;
            let color = FACE_COLORS[face];
            let pieceId = 0;
            let name = 'Corner';

            if (cornerPiece) {
              pieceId = cornerPiece.id;
              name = cornerPiece.name;
              const slotFaceIdx = CORNER_ORIENTED_FACES[cornerPosIdx].indexOf(face);
              const pieceFaceIdx = (slotFaceIdx - cornerPiece.orientation + 3) % 3;
              const pieceFaceName = CORNER_ORIENTED_FACES[cornerPiece.id][pieceFaceIdx];
              color = FACE_COLORS[pieceFaceName] || FACE_COLORS[face];
            }

            row.push({ face, row: r, col: c, color, pieceType: 'corner', pieceId, name });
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
   * Returns language-agnostic structured error codes for UI translation via t().
   */
  static reconstructFrom2DNet(net: Net2DFaces): ReconstructionResult {
    const errors: ReconstructionError[] = [];
    const invalidPieces: ReconstructionResult['invalidPieces'] = [];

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

    const colorCounts: Record<FaceName, number> = { U: 0, D: 0, F: 0, B: 0, L: 0, R: 0 };

    for (const face of FACE_NAMES) {
      const grid = net[face];
      if (!grid) {
        errors.push({ code: 'MISSING_FACE', face });
        continue;
      }
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cellColor = grid[r]?.[c]?.color;
          if (cellColor) {
            const fn = colorToFaceName(cellColor);
            if (fn) colorCounts[fn]++;
          }
        }
      }
    }

    let isValidColorCount = true;
    for (const fn of FACE_NAMES) {
      if (colorCounts[fn] !== 9) {
        isValidColorCount = false;
        errors.push({ code: 'INVALID_COLOR_COUNT', face: fn, count: colorCounts[fn] });
      }
    }

    const reconstructedCorners: CornerPiece[] = new Array(8);
    const seenCornerIds = new Set<number>();

    for (const slot of CORNER_SLOTS) {
      const colors = slot.facelets.map((fl) => net[fl.face]?.[fl.r]?.[fl.c]?.color || '');
      const pieceFaces = colors.map((col) => colorToFaceName(col));

      if (pieceFaces.some((f) => !f)) {
        const error: ReconstructionError = { code: 'CORNER_UNIDENTIFIED', slotName: slot.name };
        errors.push(error);
        invalidPieces.push({
          type: 'corner',
          slotName: slot.name,
          faces: pieceFaces.filter(Boolean) as FaceName[],
          colors,
          error,
        });
        continue;
      }

      const triplet: [FaceName, FaceName, FaceName] = [
        pieceFaces[0]!,
        pieceFaces[1]!,
        pieceFaces[2]!,
      ];

      if (new Set(triplet).size !== 3) {
        const error: ReconstructionError = {
          code: 'CORNER_DUPLICATE_COLORS',
          slotName: slot.name,
          faces: triplet,
        };
        errors.push(error);
        invalidPieces.push({ type: 'corner', slotName: slot.name, faces: triplet, colors, error });
        continue;
      }

      const matched = INITIAL_CORNERS.find((ic) => {
        const s = new Set(ic.faces);
        return s.has(triplet[0]) && s.has(triplet[1]) && s.has(triplet[2]);
      });

      if (!matched) {
        const error: ReconstructionError = {
          code: 'CORNER_IMPOSSIBLE_COLORS',
          slotName: slot.name,
          faces: triplet,
        };
        errors.push(error);
        invalidPieces.push({ type: 'corner', slotName: slot.name, faces: triplet, colors, error });
        continue;
      }

      const refFaces = CORNER_ORIENTED_FACES[matched.id];
      const primaryFaceIdx = triplet.indexOf(refFaces[0]);
      if (
        primaryFaceIdx < 0 ||
        triplet[(primaryFaceIdx + 1) % 3] !== refFaces[1] ||
        triplet[(primaryFaceIdx + 2) % 3] !== refFaces[2]
      ) {
        const error: ReconstructionError = {
          code: 'CORNER_MIRRORED',
          slotName: slot.name,
          pieceName: matched.name,
          faces: triplet,
        };
        errors.push(error);
        invalidPieces.push({ type: 'corner', slotName: slot.name, faces: triplet, colors, error });
        continue;
      }

      if (seenCornerIds.has(matched.id)) {
        const error: ReconstructionError = {
          code: 'CORNER_DUPLICATE_PIECE',
          slotName: slot.name,
          pieceName: matched.name,
        };
        errors.push(error);
        invalidPieces.push({ type: 'corner', slotName: slot.name, faces: triplet, colors, error });
      }
      seenCornerIds.add(matched.id);

      reconstructedCorners[matched.id] = {
        id: matched.id,
        name: matched.name,
        homePos: { ...matched.homePos },
        pos: slot.slotId,
        orientation: primaryFaceIdx,
        faces: [...matched.faces],
      };
    }

    const reconstructedEdges: EdgePiece[] = new Array(12);
    const seenEdgeIds = new Set<number>();

    for (const slot of EDGE_SLOTS) {
      const colors = slot.facelets.map((fl) => net[fl.face]?.[fl.r]?.[fl.c]?.color || '');
      const pieceFaces = colors.map((col) => colorToFaceName(col));

      if (pieceFaces.some((f) => !f)) {
        const error: ReconstructionError = { code: 'EDGE_UNIDENTIFIED', slotName: slot.name };
        errors.push(error);
        invalidPieces.push({
          type: 'edge',
          slotName: slot.name,
          faces: pieceFaces.filter(Boolean) as FaceName[],
          colors,
          error,
        });
        continue;
      }

      const pair: [FaceName, FaceName] = [pieceFaces[0]!, pieceFaces[1]!];

      if (pair[0] === pair[1]) {
        const error: ReconstructionError = {
          code: 'EDGE_DUPLICATE_COLORS',
          slotName: slot.name,
          faces: pair,
        };
        errors.push(error);
        invalidPieces.push({ type: 'edge', slotName: slot.name, faces: pair, colors, error });
        continue;
      }

      const matched = INITIAL_EDGES.find((ie) => {
        const s = new Set(ie.faces);
        return s.has(pair[0]) && s.has(pair[1]);
      });

      if (!matched) {
        const error: ReconstructionError = {
          code: 'EDGE_IMPOSSIBLE_COLORS',
          slotName: slot.name,
          faces: pair,
        };
        errors.push(error);
        invalidPieces.push({ type: 'edge', slotName: slot.name, faces: pair, colors, error });
        continue;
      }

      if (seenEdgeIds.has(matched.id)) {
        const error: ReconstructionError = {
          code: 'EDGE_DUPLICATE_PIECE',
          slotName: slot.name,
          pieceName: matched.name,
        };
        errors.push(error);
        invalidPieces.push({ type: 'edge', slotName: slot.name, faces: pair, colors, error });
      }
      seenEdgeIds.add(matched.id);

      reconstructedEdges[matched.id] = {
        id: matched.id,
        name: matched.name,
        homePos: { ...matched.homePos },
        pos: slot.slotId,
        orientation: pair[0] === matched.faces[0] ? 0 : 1,
        faces: [...matched.faces],
      };
    }

    const hasAllCorners = seenCornerIds.size === 8 && reconstructedCorners.every(Boolean);
    const hasAllEdges = seenEdgeIds.size === 12 && reconstructedEdges.every(Boolean);

    if (!hasAllCorners || !hasAllEdges || !isValidColorCount || invalidPieces.length > 0) {
      return { success: false, errors, colorCounts, isValidColorCount, invalidPieces };
    }

    const state: CubeState = {
      corners: reconstructedCorners,
      edges: reconstructedEdges,
      centers: INITIAL_CENTERS.map((c) => ({ ...c })),
    };

    return {
      success: true,
      state,
      errors,
      colorCounts,
      isValidColorCount,
      orbitValidation: RubikGroupAlgebra.validateSolutionOrbit(state),
      invalidPieces,
    };
  }
}
