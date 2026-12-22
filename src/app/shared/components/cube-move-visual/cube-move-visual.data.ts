import { FACE_COLORS, RubikGroupAlgebra } from '../../../core/math/group-algebra';
import {
  type FaceName,
  type Net2DFaces,
  type StandardMove,
} from '../../../core/models/cube.models';

export type CellToken = FaceName | 'X';
export type FaceGrid = [
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
];

export type MoveVisualVariant =
  | 'move'
  | 'scrambled'
  | 'hold-home'
  | 'hold-daisy'
  | 'hold-solve'
  | 'clock-cw'
  | 'clock-ccw'
  | 'clock-double';

export interface MoveVisualDef {
  u: FaceGrid;
  f: FaceGrid;
  r: FaceGrid;
  arrowKind?: string;
  accent: string;
  faceLabels?: boolean;
  rimSide?: 'left' | 'bottom' | 'back';
  rimColor?: string;
}

export interface AxisTurnConfig {
  axis: 'x' | 'y' | 'z';
  sliceCoord: -1 | 0 | 1;
  targetAngleRad: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface HeroStep {
  net: Net2DFaces;
  move: StandardMove | null;
  durationMs: number;
  turnMs: number;
}

export const MOVE_MUTED_FILL = '#293548';
export const MOVE_MUTED_STROKE = '#475569';
export const MOVE_ACTIVE_STROKE = '#090d16';
export const BODY_PLASTIC_FILL = '#090d16';
export const BODY_PLASTIC_STROKE = '#1e293b';

export const MOVE_TOKEN_COLORS: Record<CellToken, string> = {
  U: FACE_COLORS.U,
  D: FACE_COLORS.D,
  F: FACE_COLORS.F,
  B: FACE_COLORS.B,
  L: FACE_COLORS.L,
  R: FACE_COLORS.R,
  X: MOVE_MUTED_FILL,
};

const HEX_TO_TOKEN: Record<string, FaceName> = Object.fromEntries(
  (Object.entries(FACE_COLORS) as [FaceName, string][]).map(([face, hex]) => [
    hex.toLowerCase(),
    face,
  ]),
) as Record<string, FaceName>;

export function netFaceToGrid(netFace: Net2DFaces[FaceName]): FaceGrid {
  return netFace.map((row) =>
    row.map((cell) => HEX_TO_TOKEN[cell.color.toLowerCase()] ?? 'X'),
  ) as FaceGrid;
}

const HERO_SCRAMBLE_MOVES: readonly StandardMove[] = ['R', 'U', "F'", "L'", 'D', 'B2', "R'", 'U'];
const HERO_SOLVE_MOVES: readonly StandardMove[] = RubikGroupAlgebra.parseAlgorithm(
  RubikGroupAlgebra.invertAlgorithm([...HERO_SCRAMBLE_MOVES]),
);

export const HERO_TIMELINE: readonly HeroStep[] = (() => {
  const steps: HeroStep[] = [];
  let state = RubikGroupAlgebra.applyAlgorithm(
    RubikGroupAlgebra.createIdentityState(),
    HERO_SCRAMBLE_MOVES,
  );

  steps.push({
    net: RubikGroupAlgebra.compute2DNet(state),
    move: null,
    durationMs: 480,
    turnMs: 0,
  });

  for (const move of HERO_SOLVE_MOVES) {
    steps.push({
      net: RubikGroupAlgebra.compute2DNet(state),
      move,
      durationMs: 520,
      turnMs: 410,
    });
    state = RubikGroupAlgebra.applyMove(state, move);
  }

  steps.push({
    net: RubikGroupAlgebra.compute2DNet(state),
    move: null,
    durationMs: 1400,
    turnMs: 0,
  });

  for (const move of HERO_SCRAMBLE_MOVES) {
    steps.push({
      net: RubikGroupAlgebra.compute2DNet(state),
      move,
      durationMs: 310,
      turnMs: 240,
    });
    state = RubikGroupAlgebra.applyMove(state, move);
  }

  return steps;
})();

export const HERO_TOTAL_DURATION_MS = HERO_TIMELINE.reduce((acc, s) => acc + s.durationMs, 0);

export const AXIS_TURN_CONFIGS: Record<string, AxisTurnConfig> = {
  R: { axis: 'x', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
  "R'": { axis: 'x', sliceCoord: 1, targetAngleRad: Math.PI / 2 },
  R2: { axis: 'x', sliceCoord: 1, targetAngleRad: -Math.PI },

  L: { axis: 'x', sliceCoord: -1, targetAngleRad: Math.PI / 2 },
  "L'": { axis: 'x', sliceCoord: -1, targetAngleRad: -Math.PI / 2 },
  L2: { axis: 'x', sliceCoord: -1, targetAngleRad: Math.PI },

  U: { axis: 'y', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
  "U'": { axis: 'y', sliceCoord: 1, targetAngleRad: Math.PI / 2 },
  U2: { axis: 'y', sliceCoord: 1, targetAngleRad: -Math.PI },

  D: { axis: 'y', sliceCoord: -1, targetAngleRad: Math.PI / 2 },
  "D'": { axis: 'y', sliceCoord: -1, targetAngleRad: -Math.PI / 2 },
  D2: { axis: 'y', sliceCoord: -1, targetAngleRad: Math.PI },

  F: { axis: 'z', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
  "F'": { axis: 'z', sliceCoord: 1, targetAngleRad: Math.PI / 2 },
  F2: { axis: 'z', sliceCoord: 1, targetAngleRad: -Math.PI },

  B: { axis: 'z', sliceCoord: -1, targetAngleRad: Math.PI / 2 },
  "B'": { axis: 'z', sliceCoord: -1, targetAngleRad: -Math.PI / 2 },
  B2: { axis: 'z', sliceCoord: -1, targetAngleRad: Math.PI },

  M: { axis: 'x', sliceCoord: 0, targetAngleRad: Math.PI / 2 },
  "M'": { axis: 'x', sliceCoord: 0, targetAngleRad: -Math.PI / 2 },
  M2: { axis: 'x', sliceCoord: 0, targetAngleRad: Math.PI },

  E: { axis: 'y', sliceCoord: 0, targetAngleRad: Math.PI / 2 },
  "E'": { axis: 'y', sliceCoord: 0, targetAngleRad: -Math.PI / 2 },
  E2: { axis: 'y', sliceCoord: 0, targetAngleRad: Math.PI },

  S: { axis: 'z', sliceCoord: 0, targetAngleRad: -Math.PI / 2 },
  "S'": { axis: 'z', sliceCoord: 0, targetAngleRad: Math.PI / 2 },
  S2: { axis: 'z', sliceCoord: 0, targetAngleRad: -Math.PI },
};

function makeBlankGrid(center?: FaceName): FaceGrid {
  return [
    ['X', 'X', 'X'],
    ['X', center ?? 'X', 'X'],
    ['X', 'X', 'X'],
  ];
}

function makeFullGrid(face: FaceName): FaceGrid {
  return [
    [face, face, face],
    [face, face, face],
    [face, face, face],
  ];
}

const R_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: [
    ['X', 'X', 'U'],
    ['X', 'X', 'U'],
    ['X', 'X', 'U'],
  ],
  f: [
    ['X', 'X', 'F'],
    ['X', 'X', 'F'],
    ['X', 'X', 'F'],
  ],
  r: makeFullGrid('R'),
  accent: '#f87171',
};

const L_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: [
    ['U', 'X', 'X'],
    ['U', 'X', 'X'],
    ['U', 'X', 'X'],
  ],
  f: [
    ['F', 'X', 'X'],
    ['F', 'X', 'X'],
    ['F', 'X', 'X'],
  ],
  r: makeBlankGrid(),
  accent: '#fb923c',
  rimSide: 'left',
  rimColor: FACE_COLORS.L,
};

const U_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: makeFullGrid('U'),
  f: [
    ['F', 'F', 'F'],
    ['X', 'X', 'X'],
    ['X', 'X', 'X'],
  ],
  r: [
    ['R', 'R', 'R'],
    ['X', 'X', 'X'],
    ['X', 'X', 'X'],
  ],
  accent: '#facc15',
};

const D_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: makeBlankGrid('U'),
  f: [
    ['X', 'X', 'X'],
    ['X', 'X', 'X'],
    ['F', 'F', 'F'],
  ],
  r: [
    ['X', 'X', 'X'],
    ['X', 'X', 'X'],
    ['R', 'R', 'R'],
  ],
  accent: '#38bdf8',
  rimSide: 'bottom',
  rimColor: FACE_COLORS.D,
};

const F_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: [
    ['X', 'X', 'X'],
    ['X', 'X', 'X'],
    ['U', 'U', 'U'],
  ],
  f: makeFullGrid('F'),
  r: [
    ['R', 'X', 'X'],
    ['R', 'X', 'X'],
    ['R', 'X', 'X'],
  ],
  accent: '#4ade80',
};

const B_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: [
    ['U', 'U', 'U'],
    ['X', 'X', 'X'],
    ['X', 'X', 'X'],
  ],
  f: makeBlankGrid(),
  r: [
    ['X', 'X', 'R'],
    ['X', 'X', 'R'],
    ['X', 'X', 'R'],
  ],
  accent: '#60a5fa',
  rimSide: 'back',
  rimColor: FACE_COLORS.B,
};

const M_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: [
    ['X', 'U', 'X'],
    ['X', 'U', 'X'],
    ['X', 'U', 'X'],
  ],
  f: [
    ['X', 'F', 'X'],
    ['X', 'F', 'X'],
    ['X', 'F', 'X'],
  ],
  r: makeBlankGrid(),
  accent: '#c084fc',
};

const E_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: makeBlankGrid(),
  f: [
    ['X', 'X', 'X'],
    ['F', 'F', 'F'],
    ['X', 'X', 'X'],
  ],
  r: [
    ['X', 'X', 'X'],
    ['R', 'R', 'R'],
    ['X', 'X', 'X'],
  ],
  accent: '#c084fc',
};

const S_SLICE_DEF: Omit<MoveVisualDef, 'arrowKind'> = {
  u: [
    ['X', 'X', 'X'],
    ['U', 'U', 'U'],
    ['X', 'X', 'X'],
  ],
  f: makeBlankGrid(),
  r: [
    ['X', 'R', 'X'],
    ['X', 'R', 'X'],
    ['X', 'R', 'X'],
  ],
  accent: '#c084fc',
};

export const MOVE_DEFS: Record<string, MoveVisualDef> = {
  R: { ...R_SLICE_DEF, arrowKind: 'R' },
  "R'": { ...R_SLICE_DEF, arrowKind: "R'" },
  R2: { ...R_SLICE_DEF, arrowKind: 'R2' },

  L: { ...L_SLICE_DEF, arrowKind: 'L' },
  "L'": { ...L_SLICE_DEF, arrowKind: "L'" },
  L2: { ...L_SLICE_DEF, arrowKind: 'L2' },

  U: { ...U_SLICE_DEF, arrowKind: 'U' },
  "U'": { ...U_SLICE_DEF, arrowKind: "U'" },
  U2: { ...U_SLICE_DEF, arrowKind: 'U2' },

  D: { ...D_SLICE_DEF, arrowKind: 'D' },
  "D'": { ...D_SLICE_DEF, arrowKind: "D'" },
  D2: { ...D_SLICE_DEF, arrowKind: 'D2' },

  F: { ...F_SLICE_DEF, arrowKind: 'F' },
  "F'": { ...F_SLICE_DEF, arrowKind: "F'" },
  F2: { ...F_SLICE_DEF, arrowKind: 'F2' },

  B: { ...B_SLICE_DEF, arrowKind: 'B' },
  "B'": { ...B_SLICE_DEF, arrowKind: "B'" },
  B2: { ...B_SLICE_DEF, arrowKind: 'B2' },

  M: { ...M_SLICE_DEF, arrowKind: 'M' },
  "M'": { ...M_SLICE_DEF, arrowKind: "M'" },
  M2: { ...M_SLICE_DEF, arrowKind: 'M2' },

  E: { ...E_SLICE_DEF, arrowKind: 'E' },
  "E'": { ...E_SLICE_DEF, arrowKind: "E'" },
  E2: { ...E_SLICE_DEF, arrowKind: 'E2' },

  S: { ...S_SLICE_DEF, arrowKind: 'S' },
  "S'": { ...S_SLICE_DEF, arrowKind: "S'" },
  S2: { ...S_SLICE_DEF, arrowKind: 'S2' },
};

export const VARIANT_DEFS: Record<Exclude<MoveVisualVariant, 'move'>, MoveVisualDef> = {
  scrambled: {
    u: [
      ['L', 'D', 'R'],
      ['F', 'U', 'L'],
      ['D', 'R', 'B'],
    ],
    f: [
      ['B', 'D', 'L'],
      ['B', 'F', 'U'],
      ['R', 'L', 'U'],
    ],
    r: [
      ['D', 'B', 'U'],
      ['L', 'R', 'D'],
      ['F', 'D', 'B'],
    ],
    accent: '#38bdf8',
  },
  'hold-home': {
    u: makeFullGrid('U'),
    f: makeFullGrid('F'),
    r: makeFullGrid('R'),
    accent: '#38bdf8',
    faceLabels: true,
  },
  'hold-daisy': {
    u: [
      ['X', 'D', 'X'],
      ['D', 'U', 'D'],
      ['X', 'D', 'X'],
    ],
    f: makeBlankGrid('F'),
    r: makeBlankGrid('R'),
    accent: '#facc15',
    rimSide: 'bottom',
    rimColor: FACE_COLORS.D,
  },
  'hold-solve': {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['X', 'F', 'X'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['X', 'R', 'X'],
      ['R', 'R', 'R'],
    ],
    accent: '#ffffff',
    rimSide: 'bottom',
    rimColor: FACE_COLORS.D,
  },
  'clock-cw': {
    ...F_SLICE_DEF,
    arrowKind: 'F',
    accent: '#38bdf8',
  },
  'clock-ccw': {
    ...F_SLICE_DEF,
    arrowKind: "F'",
    accent: '#fbbf24',
  },
  'clock-double': {
    ...F_SLICE_DEF,
    arrowKind: 'F2',
    accent: '#34d399',
  },
};

export const CUBIE_BODY_FACES: readonly {
  face: FaceName;
  normal: Vec3;
  bodyVerts: readonly [Vec3, Vec3, Vec3, Vec3];
  stickerVerts: readonly [Vec3, Vec3, Vec3, Vec3];
  isExterior: (ix: number, iy: number, iz: number) => boolean;
}[] = [
  {
    face: 'U',
    normal: { x: 0, y: 1, z: 0 },
    bodyVerts: [
      { x: -0.49, y: 0.49, z: -0.49 },
      { x: 0.49, y: 0.49, z: -0.49 },
      { x: 0.49, y: 0.49, z: 0.49 },
      { x: -0.49, y: 0.49, z: 0.49 },
    ],
    stickerVerts: [
      { x: -0.4, y: 0.496, z: -0.4 },
      { x: 0.4, y: 0.496, z: -0.4 },
      { x: 0.4, y: 0.496, z: 0.4 },
      { x: -0.4, y: 0.496, z: 0.4 },
    ],
    isExterior: (_ix, iy) => iy === 1,
  },
  {
    face: 'D',
    normal: { x: 0, y: -1, z: 0 },
    bodyVerts: [
      { x: -0.49, y: -0.49, z: 0.49 },
      { x: 0.49, y: -0.49, z: 0.49 },
      { x: 0.49, y: -0.49, z: -0.49 },
      { x: -0.49, y: -0.49, z: -0.49 },
    ],
    stickerVerts: [
      { x: -0.4, y: -0.496, z: 0.4 },
      { x: 0.4, y: -0.496, z: 0.4 },
      { x: 0.4, y: -0.496, z: -0.4 },
      { x: -0.4, y: -0.496, z: -0.4 },
    ],
    isExterior: (_ix, iy) => iy === -1,
  },
  {
    face: 'F',
    normal: { x: 0, y: 0, z: 1 },
    bodyVerts: [
      { x: -0.49, y: 0.49, z: 0.49 },
      { x: 0.49, y: 0.49, z: 0.49 },
      { x: 0.49, y: -0.49, z: 0.49 },
      { x: -0.49, y: -0.49, z: 0.49 },
    ],
    stickerVerts: [
      { x: -0.4, y: 0.4, z: 0.496 },
      { x: 0.4, y: 0.4, z: 0.496 },
      { x: 0.4, y: -0.4, z: 0.496 },
      { x: -0.4, y: -0.4, z: 0.496 },
    ],
    isExterior: (_ix, _iy, iz) => iz === 1,
  },
  {
    face: 'B',
    normal: { x: 0, y: 0, z: -1 },
    bodyVerts: [
      { x: 0.49, y: 0.49, z: -0.49 },
      { x: -0.49, y: 0.49, z: -0.49 },
      { x: -0.49, y: -0.49, z: -0.49 },
      { x: 0.49, y: -0.49, z: -0.49 },
    ],
    stickerVerts: [
      { x: 0.4, y: 0.4, z: -0.496 },
      { x: -0.4, y: 0.4, z: -0.496 },
      { x: -0.4, y: -0.4, z: -0.496 },
      { x: 0.4, y: -0.4, z: -0.496 },
    ],
    isExterior: (_ix, _iy, iz) => iz === -1,
  },
  {
    face: 'R',
    normal: { x: 1, y: 0, z: 0 },
    bodyVerts: [
      { x: 0.49, y: 0.49, z: 0.49 },
      { x: 0.49, y: 0.49, z: -0.49 },
      { x: 0.49, y: -0.49, z: -0.49 },
      { x: 0.49, y: -0.49, z: 0.49 },
    ],
    stickerVerts: [
      { x: 0.496, y: 0.4, z: 0.4 },
      { x: 0.496, y: 0.4, z: -0.4 },
      { x: 0.496, y: -0.4, z: -0.4 },
      { x: 0.496, y: -0.4, z: 0.4 },
    ],
    isExterior: (ix) => ix === 1,
  },
  {
    face: 'L',
    normal: { x: -1, y: 0, z: 0 },
    bodyVerts: [
      { x: -0.49, y: 0.49, z: -0.49 },
      { x: -0.49, y: 0.49, z: 0.49 },
      { x: -0.49, y: -0.49, z: 0.49 },
      { x: -0.49, y: -0.49, z: -0.49 },
    ],
    stickerVerts: [
      { x: -0.496, y: 0.4, z: -0.4 },
      { x: -0.496, y: 0.4, z: 0.4 },
      { x: -0.496, y: -0.4, z: 0.4 },
      { x: -0.496, y: -0.4, z: -0.4 },
    ],
    isExterior: (ix) => ix === -1,
  },
];

export function rotatePoint(v: Vec3, axis: 'x' | 'y' | 'z', angle: number): Vec3 {
  if (angle === 0) return v;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (axis === 'x') return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c };
  if (axis === 'y') return { x: v.z * s + v.x * c, y: v.y, z: v.z * c - v.x * s };
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z };
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
