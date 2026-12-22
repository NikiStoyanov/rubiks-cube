import { BASE_TURNS, FACE_NAMES, RubikGroupAlgebra } from './group-algebra';
import { type CubeState, type StandardMove, type TutorialStepId } from '../models/cube.models';

export interface SolverStage {
  stageNumber: number; // 1 to 8 matching tutorial steps
  stageId: TutorialStepId;
  moves: StandardMove[];
  algoString: string;
  stateAfter: CubeState;
  wasAlreadySolved: boolean;
}

export interface SolveResult {
  isValid: boolean;
  isAlreadySolved: boolean;
  stages: SolverStage[];
  allMoves: StandardMove[];
  totalMoves: number;
  algorithmString: string;
  estimatedTimeMs: number;
}

/**
 * Compact slot-indexed representation for sub-millisecond solving.
 * cp[slot] = corner piece ID (0..7), co[slot] = corner orientation (0..2)
 * ep[slot] = edge piece ID (0..11), eo[slot] = edge orientation (0..1)
 */
interface FastCube {
  cp: Uint8Array;
  co: Uint8Array;
  ep: Uint8Array;
  eo: Uint8Array;
}

const MOVE_NAMES: readonly StandardMove[] = [
  'U',
  'U2',
  "U'",
  'D',
  'D2',
  "D'",
  'F',
  'F2',
  "F'",
  'B',
  'B2',
  "B'",
  'L',
  'L2',
  "L'",
  'R',
  'R2',
  "R'",
];

const MOVE_INDEX_BY_NAME = new Map<string, number>(MOVE_NAMES.map((name, idx) => [name, idx]));

// Derive turn specs directly from BASE_TURNS (single source of truth for cube geometry)
const BASE_CYCLE_SPEC = FACE_NAMES.map((face) => {
  const def = BASE_TURNS[face];
  return {
    c: def.cornerCycle,
    d: def.cornerDeltaO,
    e: def.edgeCycle,
    f: def.edgeFlip,
  };
});

// Precomputed 18-move edge (pos * 2 + ori) transition table for O(1) Daisy BFS
const EDGE_TRANS = new Uint8Array(18 * 24);
for (let fi = 0; fi < 6; fi++) {
  const spec = BASE_CYCLE_SPEC[fi];
  for (let pow = 1; pow <= 3; pow++) {
    const mi = fi * 3 + (pow - 1);
    for (let s = 0; s < 24; s++) {
      let pos = s >> 1;
      let ori = s & 1;
      for (let k = 0; k < pow; k++) {
        const idx = spec.e.indexOf(pos);
        if (idx !== -1) {
          ori = (ori + spec.f[idx]) & 1;
          pos = spec.e[(idx + 1) & 3];
        }
      }
      EDGE_TRANS[mi * 24 + s] = (pos << 1) | ori;
    }
  }
}

// Bitmask of U-layer white petals (pos 0,1,2,3 with eo === 0 => edge key bits 0,2,4,6)
const DAISY_PETAL_MASK = (1 << 0) | (1 << 2) | (1 << 4) | (1 << 6);

const ROTATED_FACE_MAP: readonly Record<string, string>[] = [
  { F: 'F', R: 'R', B: 'B', L: 'L', U: 'U', D: 'D' },
  { F: 'R', R: 'B', B: 'L', L: 'F', U: 'U', D: 'D' },
  { F: 'B', R: 'L', B: 'F', L: 'R', U: 'U', D: 'D' },
  { F: 'L', R: 'F', B: 'R', L: 'B', U: 'U', D: 'D' },
];

function compileAlgo(algo: string, frontIdx = 0): readonly number[] {
  const faceMap = ROTATED_FACE_MAP[frontIdx];
  return algo
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const rot = (faceMap[tok[0]] ?? tok[0]) + tok.slice(1);
      const idx = MOVE_INDEX_BY_NAME.get(rot);
      if (idx === undefined) {
        throw new Error(`Unsupported solver move token: ${rot}`);
      }
      return idx;
    });
}

const STAGE2_DROP_MOVES: readonly number[] = [
  MOVE_INDEX_BY_NAME.get('F2')!,
  MOVE_INDEX_BY_NAME.get('R2')!,
  MOVE_INDEX_BY_NAME.get('B2')!,
  MOVE_INDEX_BY_NAME.get('L2')!,
];

const CORNER_FRONT_IDX: readonly number[] = [3, 0, 1, 2];

const STAGE3_TRIGGERS = {
  insertByFrontAndOri: [0, 1, 2, 3].map((ff) => [
    compileAlgo("R U2 R' U' R U R'", ff),
    compileAlgo("F' U' F", ff),
    compileAlgo("R U R'", ff),
  ]),
  liftFromBottomSlot: [3, 0, 1, 2].map((ff) => compileAlgo("R U R'", ff)),
};

const STAGE4_LEFT_ALGOS = [0, 1, 2, 3].map((ff) => compileAlgo("U' L' U' L U F U F'", ff));
const STAGE4_RIGHT_ALGOS = [0, 1, 2, 3].map((ff) => compileAlgo("U R U R' U' F' U' F", ff));
const STAGE4_INSERT_TABLE: readonly (readonly { targetU: number; algo: readonly number[] }[])[] = [
  [
    { targetU: 3, algo: STAGE4_RIGHT_ALGOS[3] },
    { targetU: 0, algo: STAGE4_LEFT_ALGOS[0] },
  ],
  [
    { targetU: 1, algo: STAGE4_LEFT_ALGOS[1] },
    { targetU: 0, algo: STAGE4_RIGHT_ALGOS[0] },
  ],
  [
    { targetU: 1, algo: STAGE4_RIGHT_ALGOS[1] },
    { targetU: 2, algo: STAGE4_LEFT_ALGOS[2] },
  ],
  [
    { targetU: 3, algo: STAGE4_LEFT_ALGOS[3] },
    { targetU: 2, algo: STAGE4_RIGHT_ALGOS[2] },
  ],
];

const DAISY_BUF_CAP = 16384;
const DAISY_Q_MASK = new Int32Array(DAISY_BUF_CAP);
const DAISY_Q_PARENT = new Int32Array(DAISY_BUF_CAP);
const DAISY_Q_MOVE = new Int8Array(DAISY_BUF_CAP);

const STAGE5_YELLOW_CROSS_ALGO = compileAlgo("F R U R' U' F'");
const STAGE6_SUNE_ALGO = compileAlgo("R U R' U R U2 R'");
const STAGE7_CORNER_ALGOS = [0, 1, 2, 3].map((ff) =>
  compileAlgo("L' U R U' L U R' R U R' U R U2 R'", ff),
);
const STAGE7_LEFT_PAIRS: readonly (readonly [number, number, number])[] = [
  [0, 3, 0],
  [0, 1, 1],
  [1, 2, 2],
  [2, 3, 3],
];
const STAGE8_EDGE_CYCLE_ALGOS = [0, 1, 2, 3].map((ff) => compileAlgo("F2 U L R' F2 L' R U F2", ff));
const STAGE8_BACK_TO_FRONT: readonly number[] = [2, 3, 0, 1];

function buildStage(
  stageNumber: number,
  stageId: TutorialStepId,
  rawMoves: readonly number[],
  cube: FastCube,
): SolverStage {
  const moves = indicesToCompressedMoves(rawMoves);
  return {
    stageNumber,
    stageId,
    moves,
    algoString: moves.join(' '),
    stateAfter: FastCubeEngine.toCubeState(cube),
    wasAlreadySolved: moves.length === 0,
  };
}

/**
 * Tutorial-aligned 8-stage Layer-by-Layer (LBL) Rubik's Cube Solver.
 * Every stage mirrors tutorial steps 1..8 and runs in < 1 ms using slot-indexed typed arrays.
 */
export class CubeSolver {
  static solve(initialState: CubeState): SolveResult {
    const startTime = performance.now();

    if (RubikGroupAlgebra.isIdentity(initialState)) {
      return {
        isValid: true,
        isAlreadySolved: true,
        stages: [],
        allMoves: [],
        totalMoves: 0,
        algorithmString: '',
        estimatedTimeMs: Math.round((performance.now() - startTime) * 100) / 100,
      };
    }

    const cube = FastCubeEngine.fromCubeState(initialState);
    const stages: SolverStage[] = [];
    const allMoves: StandardMove[] = [];

    const pushStage = (stage: SolverStage): void => {
      stages.push(stage);
      allMoves.push(...stage.moves);
    };

    pushStage(CubeSolver.solveStage1WhiteDaisy(cube));
    pushStage(CubeSolver.solveStage2WhiteCross(cube));
    pushStage(CubeSolver.solveStage3WhiteCorners(cube));
    pushStage(CubeSolver.solveStage4SecondLayer(cube));
    pushStage(CubeSolver.solveStage5YellowCross(cube));
    pushStage(CubeSolver.solveStage6YellowFace(cube));
    pushStage(CubeSolver.solveStage7PositionYellowCorners(cube));
    pushStage(CubeSolver.solveStage8SolveFinalEdges(cube));

    const endTime = performance.now();
    const lastStage = stages[stages.length - 1];

    return {
      isValid: !!lastStage && RubikGroupAlgebra.isIdentity(lastStage.stateAfter),
      isAlreadySolved: false,
      stages,
      allMoves,
      totalMoves: allMoves.length,
      algorithmString: allMoves.join(' '),
      estimatedTimeMs: Math.max(0.01, Math.round((endTime - startTime) * 100) / 100),
    };
  }

  private static isWhiteCrossSolved(cube: FastCube): boolean {
    for (let id = 8; id <= 11; id++) {
      if (cube.ep[id] !== id || cube.eo[id] !== 0) return false;
    }
    return true;
  }

  private static solveStage1WhiteDaisy(cube: FastCube): SolverStage {
    if (CubeSolver.isWhiteCrossSolved(cube)) {
      return buildStage(1, 'white_daisy', [], cube);
    }

    const posOri = [0, 0, 0, 0];
    for (let slot = 0; slot < 12; slot++) {
      const piece = cube.ep[slot];
      if (piece >= 8) {
        posOri[piece - 8] = (slot << 1) | cube.eo[slot];
      }
    }

    let mask = (1 << posOri[0]) | (1 << posOri[1]) | (1 << posOri[2]) | (1 << posOri[3]);
    const rawMoves: number[] = [];

    while (countPetals(mask) < 4) {
      const targetPetals = countPetals(mask) + 1;
      const visited = new Set<number>([mask]);
      DAISY_Q_MASK[0] = mask;
      DAISY_Q_PARENT[0] = -1;
      DAISY_Q_MOVE[0] = -1;
      let qLen = 1;
      let head = 0;
      let foundIdx = -1;

      while (head < qLen) {
        const curMask = DAISY_Q_MASK[head];
        const prevMove = DAISY_Q_MOVE[head];
        const lastFace = prevMove >= 0 ? (prevMove / 3) | 0 : -1;

        for (let m = 0; m < 18; m++) {
          if (((m / 3) | 0) === lastFace) continue;
          const nextMask = applyEdgeMaskMove(curMask, m);
          if (visited.has(nextMask)) continue;
          visited.add(nextMask);

          const nextIdx = qLen;
          if (nextIdx >= DAISY_BUF_CAP) break;
          DAISY_Q_MASK[nextIdx] = nextMask;
          DAISY_Q_PARENT[nextIdx] = head;
          DAISY_Q_MOVE[nextIdx] = m;
          qLen = nextIdx + 1;

          if (countPetals(nextMask) >= targetPetals) {
            foundIdx = nextIdx;
            break;
          }
        }
        if (foundIdx !== -1 || qLen >= DAISY_BUF_CAP) break;
        head++;
      }

      if (foundIdx === -1) break;

      const seg: number[] = [];
      let trace = foundIdx;
      while (trace > 0) {
        seg.push(DAISY_Q_MOVE[trace]);
        trace = DAISY_Q_PARENT[trace];
      }
      for (let i = seg.length - 1; i >= 0; i--) {
        const m = seg[i];
        rawMoves.push(m);
        FastCubeEngine.applyMove(cube, m);
      }
      mask = DAISY_Q_MASK[foundIdx];
    }

    return buildStage(1, 'white_daisy', rawMoves, cube);
  }

  private static solveStage2WhiteCross(cube: FastCube): SolverStage {
    const rawMoves: number[] = [];

    if (!CubeSolver.isWhiteCrossSolved(cube)) {
      for (let guard = 0; guard < 12; guard++) {
        let nextSlot = -1;
        for (let s = 0; s < 4; s++) {
          if (cube.ep[s] >= 8 && cube.eo[s] === 0) {
            nextSlot = s;
            break;
          }
        }
        if (nextSlot === -1) break;

        const targetU = cube.ep[nextSlot] - 8;
        const uSteps = (nextSlot - targetU + 4) & 3;
        if (uSteps > 0) {
          const uMove = uSteps - 1;
          rawMoves.push(uMove);
          FastCubeEngine.applyMove(cube, uMove);
        }

        const dropMove = STAGE2_DROP_MOVES[targetU];
        rawMoves.push(dropMove);
        FastCubeEngine.applyMove(cube, dropMove);
      }
    }

    return buildStage(2, 'white_cross', rawMoves, cube);
  }

  private static solveStage3WhiteCorners(cube: FastCube): SolverStage {
    const rawMoves: number[] = [];

    for (const cId of [4, 5, 6, 7]) {
      if (cube.cp[cId] === cId && cube.co[cId] === 0) continue;

      let pos = FastCubeEngine.findCornerPos(cube, cId);
      if (pos >= 4) {
        FastCubeEngine.pushAndApplyAlgo(
          cube,
          STAGE3_TRIGGERS.liftFromBottomSlot[pos - 4],
          rawMoves,
        );
        pos = FastCubeEngine.findCornerPos(cube, cId);
      }

      const targetU = cId - 4;
      const uSteps = (pos - targetU + 4) & 3;
      if (uSteps > 0) {
        const uMove = uSteps - 1;
        rawMoves.push(uMove);
        FastCubeEngine.applyMove(cube, uMove);
      }

      const ori = cube.co[targetU];
      const ff = CORNER_FRONT_IDX[targetU];
      FastCubeEngine.pushAndApplyAlgo(cube, STAGE3_TRIGGERS.insertByFrontAndOri[ff][ori], rawMoves);
    }

    return buildStage(3, 'first_layer_corners', rawMoves, cube);
  }

  private static solveStage4SecondLayer(cube: FastCube): SolverStage {
    const rawMoves: number[] = [];

    for (let guard = 0; guard < 16; guard++) {
      let chosenSlot = -1;
      for (let s = 0; s < 4; s++) {
        const p = cube.ep[s];
        if (p >= 4 && p <= 7) {
          chosenSlot = s;
          break;
        }
      }

      if (chosenSlot !== -1) {
        const eId = cube.ep[chosenSlot];
        const ori = cube.eo[chosenSlot];
        const { targetU, algo } = STAGE4_INSERT_TABLE[eId - 4][ori];
        const uSteps = (chosenSlot - targetU + 4) & 3;
        if (uSteps > 0) {
          const uMove = uSteps - 1;
          rawMoves.push(uMove);
          FastCubeEngine.applyMove(cube, uMove);
        }
        FastCubeEngine.pushAndApplyAlgo(cube, algo, rawMoves);
        continue;
      }

      let stuckSlot = -1;
      for (let slot = 4; slot <= 7; slot++) {
        if (cube.ep[slot] !== slot || cube.eo[slot] !== 0) {
          stuckSlot = slot;
          break;
        }
      }
      if (stuckSlot === -1) break;

      FastCubeEngine.pushAndApplyAlgo(cube, STAGE4_LEFT_ALGOS[stuckSlot - 4], rawMoves);
    }

    return buildStage(4, 'second_layer_edges', rawMoves, cube);
  }

  private static solveStage5YellowCross(cube: FastCube): SolverStage {
    const rawMoves: number[] = [];

    for (let guard = 0; guard < 6; guard++) {
      const eo = cube.eo;
      if (eo[0] === 0 && eo[1] === 0 && eo[2] === 0 && eo[3] === 0) break;

      if (!(eo[0] === 1 && eo[1] === 1 && eo[2] === 1 && eo[3] === 1)) {
        for (let r = 0; r < 3; r++) {
          if ((eo[1] === 0 && eo[3] === 0) || (eo[2] === 0 && eo[3] === 0)) break;
          rawMoves.push(0);
          FastCubeEngine.applyMove(cube, 0);
        }
      }

      FastCubeEngine.pushAndApplyAlgo(cube, STAGE5_YELLOW_CROSS_ALGO, rawMoves);
    }

    return buildStage(5, 'yellow_cross', rawMoves, cube);
  }

  private static solveStage6YellowFace(cube: FastCube): SolverStage {
    const rawMoves: number[] = [];

    for (let guard = 0; guard < 8; guard++) {
      let solvedCorners = 0;
      for (let i = 0; i < 4; i++) {
        if (cube.co[i] === 0) solvedCorners++;
      }
      if (solvedCorners === 4) break;

      const wantOri = solvedCorners === 0 ? 1 : solvedCorners === 1 ? 0 : 2;
      let uCount = 0;
      while (cube.co[0] !== wantOri && uCount < 4) {
        FastCubeEngine.applyMove(cube, 0);
        uCount++;
      }
      if (uCount > 0) rawMoves.push(uCount - 1);

      FastCubeEngine.pushAndApplyAlgo(cube, STAGE6_SUNE_ALGO, rawMoves);
    }

    return buildStage(6, 'yellow_face', rawMoves, cube);
  }

  private static solveStage7PositionYellowCorners(cube: FastCube): SolverStage {
    const rawMoves: number[] = [];

    const alignSolvedCorners = (): number => {
      for (let u = 0; u < 4; u++) {
        if (u > 0) FastCubeEngine.applyMove(cube, 0);
        if (cube.cp[0] === 0 && cube.cp[1] === 1 && cube.cp[2] === 2 && cube.cp[3] === 3) {
          if (u > 0) rawMoves.push(u - 1);
          return u;
        }
      }
      FastCubeEngine.applyMove(cube, 0);
      return -1;
    };

    const tryFindTwoMatchingPairAndSolve = (): boolean => {
      for (let u = 0; u < 4; u++) {
        const probe = FastCubeEngine.clone(cube);
        if (u > 0) FastCubeEngine.applyMove(probe, u - 1);

        for (const [cA, cB, ff] of STAGE7_LEFT_PAIRS) {
          if (probe.cp[cA] !== cA || probe.cp[cB] !== cB) continue;

          const after = FastCubeEngine.clone(probe);
          FastCubeEngine.applyAlgo(after, STAGE7_CORNER_ALGOS[ff]);

          for (let u2 = 0; u2 < 4; u2++) {
            const check = FastCubeEngine.clone(after);
            if (u2 > 0) FastCubeEngine.applyMove(check, u2 - 1);
            if (check.cp[0] === 0 && check.cp[1] === 1 && check.cp[2] === 2 && check.cp[3] === 3) {
              if (u > 0) {
                rawMoves.push(u - 1);
                FastCubeEngine.applyMove(cube, u - 1);
              }
              FastCubeEngine.pushAndApplyAlgo(cube, STAGE7_CORNER_ALGOS[ff], rawMoves);
              if (u2 > 0) {
                rawMoves.push(u2 - 1);
                FastCubeEngine.applyMove(cube, u2 - 1);
              }
              return true;
            }
          }
        }
      }
      return false;
    };

    if (alignSolvedCorners() === -1) {
      if (!tryFindTwoMatchingPairAndSolve()) {
        FastCubeEngine.pushAndApplyAlgo(cube, STAGE7_CORNER_ALGOS[0], rawMoves);
        tryFindTwoMatchingPairAndSolve();
      }
    }

    return buildStage(7, 'position_yellow_corners', rawMoves, cube);
  }

  private static solveStage8SolveFinalEdges(cube: FastCube): SolverStage {
    const rawMoves: number[] = [];

    const areUEdgesSolved = (): boolean =>
      cube.ep[0] === 0 && cube.ep[1] === 1 && cube.ep[2] === 2 && cube.ep[3] === 3;

    const findSolvedEdgeIndex = (): number => {
      for (let k = 0; k < 4; k++) {
        if (cube.ep[k] === k) return k;
      }
      return -1;
    };

    if (!areUEdgesSolved()) {
      let solvedEdge = findSolvedEdgeIndex();
      if (solvedEdge === -1) {
        FastCubeEngine.pushAndApplyAlgo(cube, STAGE8_EDGE_CYCLE_ALGOS[0], rawMoves);
        solvedEdge = findSolvedEdgeIndex();
      }

      if (solvedEdge !== -1) {
        const ff = STAGE8_BACK_TO_FRONT[solvedEdge];
        for (let rep = 0; rep < 2 && !areUEdgesSolved(); rep++) {
          FastCubeEngine.pushAndApplyAlgo(cube, STAGE8_EDGE_CYCLE_ALGOS[ff], rawMoves);
        }
      }
    }

    return buildStage(8, 'orient_yellow_corners_solved', rawMoves, cube);
  }
}

function applyEdgeMaskMove(mask: number, moveIdx: number): number {
  const base = moveIdx * 24;
  let nextMask = 0;
  let rem = mask;
  while (rem !== 0) {
    const lsb = rem & -rem;
    const bit = 31 - Math.clz32(lsb);
    nextMask |= 1 << EDGE_TRANS[base + bit];
    rem ^= lsb;
  }
  return nextMask;
}

function countPetals(mask: number): number {
  let hits = mask & DAISY_PETAL_MASK;
  let count = 0;
  while (hits !== 0) {
    hits &= hits - 1;
    count++;
  }
  return count;
}

function indicesToCompressedMoves(raw: readonly number[]): StandardMove[] {
  const stack: { face: number; pow: number }[] = [];
  for (let i = 0; i < raw.length; i++) {
    const m = raw[i];
    const face = (m / 3) | 0;
    const pow = (m % 3) + 1;
    if (stack.length > 0 && stack[stack.length - 1].face === face) {
      const combined = (stack[stack.length - 1].pow + pow) & 3;
      if (combined === 0) {
        stack.pop();
      } else {
        stack[stack.length - 1].pow = combined;
      }
    } else {
      stack.push({ face, pow });
    }
  }
  return stack.map((item) => MOVE_NAMES[item.face * 3 + (item.pow - 1)]);
}

class FastCubeEngine {
  private static readonly SOLVED_TEMPLATE = RubikGroupAlgebra.createIdentityState();

  static fromCubeState(state: CubeState): FastCube {
    const cp = new Uint8Array(8);
    const co = new Uint8Array(8);
    const ep = new Uint8Array(12);
    const eo = new Uint8Array(12);

    for (let id = 0; id < 8; id++) {
      const c = state.corners[id];
      cp[c.pos] = id;
      co[c.pos] = c.orientation;
    }
    for (let id = 0; id < 12; id++) {
      const e = state.edges[id];
      ep[e.pos] = id;
      eo[e.pos] = e.orientation;
    }

    return { cp, co, ep, eo };
  }

  static toCubeState(cube: FastCube): CubeState {
    const tmpl = FastCubeEngine.SOLVED_TEMPLATE;
    const corners = new Array(8);
    const edges = new Array(12);

    for (let pos = 0; pos < 8; pos++) {
      const id = cube.cp[pos];
      corners[id] = {
        ...tmpl.corners[id],
        pos,
        orientation: cube.co[pos],
      };
    }
    for (let pos = 0; pos < 12; pos++) {
      const id = cube.ep[pos];
      edges[id] = {
        ...tmpl.edges[id],
        pos,
        orientation: cube.eo[pos],
      };
    }
    return { corners, edges, centers: tmpl.centers };
  }

  static clone(cube: FastCube): FastCube {
    return {
      cp: cube.cp.slice(),
      co: cube.co.slice(),
      ep: cube.ep.slice(),
      eo: cube.eo.slice(),
    };
  }

  static applyMove(cube: FastCube, moveIdx: number): void {
    const face = (moveIdx / 3) | 0;
    const count = (moveIdx % 3) + 1;
    const spec = BASE_CYCLE_SPEC[face];
    const [c0, c1, c2, c3] = spec.c;
    const [d0, d1, d2, d3] = spec.d;
    const [e0, e1, e2, e3] = spec.e;
    const [f0, f1, f2, f3] = spec.f;

    const { cp, co, ep, eo } = cube;

    for (let k = 0; k < count; k++) {
      const tCp = cp[c3];
      const tCo = co[c3];
      cp[c3] = cp[c2];
      co[c3] = (co[c2] + d2) % 3;
      cp[c2] = cp[c1];
      co[c2] = (co[c1] + d1) % 3;
      cp[c1] = cp[c0];
      co[c1] = (co[c0] + d0) % 3;
      cp[c0] = tCp;
      co[c0] = (tCo + d3) % 3;

      const tEp = ep[e3];
      const tEo = eo[e3];
      ep[e3] = ep[e2];
      eo[e3] = (eo[e2] + f2) & 1;
      ep[e2] = ep[e1];
      eo[e2] = (eo[e1] + f1) & 1;
      ep[e1] = ep[e0];
      eo[e1] = (eo[e0] + f0) & 1;
      ep[e0] = tEp;
      eo[e0] = (tEo + f3) & 1;
    }
  }

  static applyAlgo(cube: FastCube, algo: readonly number[]): void {
    for (let i = 0; i < algo.length; i++) {
      FastCubeEngine.applyMove(cube, algo[i]);
    }
  }

  static pushAndApplyAlgo(cube: FastCube, algo: readonly number[], rawOut: number[]): void {
    for (let i = 0; i < algo.length; i++) {
      const m = algo[i];
      rawOut.push(m);
      FastCubeEngine.applyMove(cube, m);
    }
  }

  static findCornerPos(cube: FastCube, cId: number): number {
    const cp = cube.cp;
    for (let pos = 0; pos < 8; pos++) {
      if (cp[pos] === cId) return pos;
    }
    return -1;
  }
}
