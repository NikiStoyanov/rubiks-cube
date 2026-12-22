import { FACE_COLORS } from '../../../core/math/group-algebra';
import { type FaceName } from '../../../core/models/cube.models';

export type CellToken = FaceName | 'X';
export type FaceGrid = [
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
];

export type StepOverlayHint =
  | 'swap-edges'
  | 'solved'
  | 'daisy-l-prime'
  | 'daisy-r'
  | 'daisy-fr'
  | 'daisy-fprime-r'
  | 'daisy-f2'
  | 'white-left-trigger'
  | 'white-right-trigger'
  | 'white-bottom-eject'
  | 'edge-left'
  | 'edge-right'
  | 'edge-eject'
  | 'corner-yellow-left'
  | 'matching-left-corners'
  | 'back-face-solved';

export interface CubeDiagramSpec {
  u: FaceGrid;
  f: FaceGrid;
  r: FaceGrid;
  d?: FaceGrid;
  highlightUFR?: boolean;
  overlayHint?: StepOverlayHint;
  showFrontLabel?: boolean;
}

export const STEP_MUTED_FILL = '#293548';
export const STEP_MUTED_STROKE = '#3b4a62';
export const STEP_ACTIVE_STROKE = '#090d16';

export const STEP_TOKEN_COLORS: Record<CellToken, string> = {
  U: FACE_COLORS.U,
  D: FACE_COLORS.D,
  F: FACE_COLORS.F,
  B: FACE_COLORS.B,
  L: FACE_COLORS.L,
  R: FACE_COLORS.R,
  X: STEP_MUTED_FILL,
};

export const FRONT_FACE_TOKEN_MAP: Record<FaceName, Record<FaceName, FaceName>> = {
  F: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
  R: { U: 'U', D: 'D', F: 'R', R: 'B', B: 'L', L: 'F' },
  B: { U: 'U', D: 'D', F: 'B', R: 'L', B: 'F', L: 'R' },
  L: { U: 'U', D: 'D', F: 'L', R: 'F', B: 'R', L: 'B' },
  U: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
  D: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
};

export function remapFaceGrid(grid: FaceGrid, faceMap: Record<FaceName, FaceName>): FaceGrid {
  return grid.map(
    (row) =>
      row.map((cell) => (cell === 'X' ? 'X' : faceMap[cell])) as [CellToken, CellToken, CellToken],
  ) as FaceGrid;
}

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

export const GOAL_SPECS: Record<string, CubeDiagramSpec> = {
  white_daisy: {
    u: [
      ['X', 'D', 'X'],
      ['D', 'U', 'D'],
      ['X', 'D', 'X'],
    ],
    f: makeBlankGrid(),
    r: makeBlankGrid(),
    showFrontLabel: true,
  },
  white_cross: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['X', 'F', 'X'],
      ['X', 'F', 'X'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['X', 'R', 'X'],
      ['X', 'R', 'X'],
    ],
    d: [
      ['X', 'D', 'X'],
      ['D', 'D', 'D'],
      ['X', 'D', 'X'],
    ],
  },
  first_layer_corners: {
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
    d: makeFullGrid('D'),
  },
  second_layer_edges: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
  },
  yellow_cross: {
    u: [
      ['X', 'U', 'X'],
      ['U', 'U', 'U'],
      ['X', 'U', 'X'],
    ],
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
  },
  yellow_face: {
    u: makeFullGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
  },
  position_yellow_corners: {
    u: makeFullGrid('U'),
    f: [
      ['F', 'X', 'F'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['R', 'X', 'R'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
  },
  orient_yellow_corners_solved: {
    u: makeFullGrid('U'),
    f: makeFullGrid('F'),
    r: makeFullGrid('R'),
    overlayHint: 'solved',
  },
};

export const CASE_SPECS: Record<string, CubeDiagramSpec> = {
  // Step 1: Daisy
  daisy_left_mid: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['D', 'X', 'X'],
      ['X', 'X', 'X'],
    ],
    r: makeBlankGrid(),
    overlayHint: 'daisy-l-prime',
    showFrontLabel: true,
  },
  daisy_right_mid: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['X', 'X', 'D'],
      ['X', 'X', 'X'],
    ],
    r: makeBlankGrid(),
    overlayHint: 'daisy-r',
    showFrontLabel: true,
  },
  daisy_top_front: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'D', 'X'],
      ['X', 'X', 'X'],
      ['X', 'X', 'X'],
    ],
    r: makeBlankGrid(),
    overlayHint: 'daisy-fr',
    showFrontLabel: true,
  },
  daisy_bottom_front: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['X', 'X', 'X'],
      ['X', 'D', 'X'],
    ],
    r: makeBlankGrid(),
    overlayHint: 'daisy-fprime-r',
    showFrontLabel: true,
  },
  daisy_underneath: {
    u: makeBlankGrid('U'),
    f: makeBlankGrid(),
    r: makeBlankGrid(),
    d: [
      ['X', 'D', 'X'],
      ['X', 'X', 'X'],
      ['X', 'X', 'X'],
    ],
    overlayHint: 'daisy-f2',
    showFrontLabel: true,
  },

  // Step 2: White Cross
  daisy: {
    u: [
      ['X', 'D', 'X'],
      ['D', 'U', 'D'],
      ['X', 'D', 'X'],
    ],
    f: [
      ['X', 'F', 'X'],
      ['X', 'F', 'X'],
      ['X', 'X', 'X'],
    ],
    r: [
      ['X', 'R', 'X'],
      ['X', 'R', 'X'],
      ['X', 'X', 'X'],
    ],
  },

  // Step 3: White Corners
  white_top_left: {
    u: [
      ['X', 'X', 'X'],
      ['X', 'U', 'X'],
      ['L', 'X', 'X'],
    ],
    f: [
      ['F', 'X', 'X'],
      ['X', 'F', 'X'],
      ['X', 'F', 'X'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['X', 'R', 'X'],
      ['X', 'R', 'X'],
    ],
    d: [
      ['X', 'D', 'X'],
      ['D', 'D', 'D'],
      ['X', 'D', 'X'],
    ],
    overlayHint: 'white-left-trigger',
    showFrontLabel: true,
  },
  white_right: {
    u: [
      ['X', 'X', 'X'],
      ['X', 'U', 'X'],
      ['X', 'X', 'R'],
    ],
    f: [
      ['X', 'X', 'F'],
      ['X', 'F', 'X'],
      ['F', 'F', 'X'],
    ],
    r: [
      ['D', 'X', 'X'],
      ['X', 'R', 'X'],
      ['X', 'R', 'R'],
    ],
    d: [
      ['D', 'D', 'X'],
      ['D', 'D', 'D'],
      ['D', 'D', 'D'],
    ],
    highlightUFR: true,
    overlayHint: 'white-right-trigger',
    showFrontLabel: true,
  },
  white_up: {
    u: [
      ['X', 'X', 'X'],
      ['X', 'U', 'X'],
      ['X', 'X', 'D'],
    ],
    f: [
      ['X', 'X', 'R'],
      ['X', 'F', 'X'],
      ['F', 'F', 'X'],
    ],
    r: [
      ['F', 'X', 'X'],
      ['X', 'R', 'X'],
      ['X', 'R', 'R'],
    ],
    d: [
      ['D', 'D', 'X'],
      ['D', 'D', 'D'],
      ['D', 'D', 'D'],
    ],
    highlightUFR: true,
    showFrontLabel: true,
  },
  white_bottom: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['X', 'F', 'X'],
      ['F', 'F', 'R'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['X', 'R', 'X'],
      ['D', 'R', 'R'],
    ],
    d: [
      ['D', 'D', 'F'],
      ['D', 'D', 'D'],
      ['D', 'D', 'D'],
    ],
    overlayHint: 'white-bottom-eject',
    showFrontLabel: true,
  },

  // Step 4: Middle Layer Edges
  insert_right: {
    u: [
      ['X', 'X', 'X'],
      ['X', 'U', 'X'],
      ['X', 'R', 'X'],
    ],
    f: [
      ['X', 'F', 'X'],
      ['F', 'F', 'X'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['X', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'edge-right',
    showFrontLabel: true,
  },
  insert_left: {
    u: [
      ['X', 'X', 'X'],
      ['X', 'U', 'X'],
      ['X', 'L', 'X'],
    ],
    f: [
      ['X', 'F', 'X'],
      ['X', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'edge-left',
    showFrontLabel: true,
  },
  stuck_middle: {
    u: [
      ['X', 'X', 'X'],
      ['X', 'U', 'X'],
      ['X', 'U', 'X'],
    ],
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'R'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['F', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'edge-eject',
    showFrontLabel: true,
  },

  // Step 5: Yellow Cross
  l_shape: {
    u: [
      ['X', 'U', 'X'],
      ['U', 'U', 'X'],
      ['X', 'X', 'X'],
    ],
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    showFrontLabel: true,
  },
  horizontal_line: {
    u: [
      ['X', 'X', 'X'],
      ['U', 'U', 'U'],
      ['X', 'X', 'X'],
    ],
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    showFrontLabel: true,
  },
  dot: {
    u: makeBlankGrid('U'),
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    showFrontLabel: true,
  },

  // Step 6: Yellow Face
  no_corners_yellow: {
    u: [
      ['X', 'U', 'X'],
      ['U', 'U', 'U'],
      ['X', 'U', 'X'],
    ],
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'corner-yellow-left',
    showFrontLabel: true,
  },
  one_corner_yellow: {
    u: [
      ['X', 'U', 'X'],
      ['U', 'U', 'U'],
      ['U', 'U', 'X'],
    ],
    f: [
      ['X', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    showFrontLabel: true,
  },
  two_corners_yellow: {
    u: [
      ['U', 'U', 'X'],
      ['U', 'U', 'U'],
      ['X', 'U', 'U'],
    ],
    f: [
      ['U', 'X', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'X', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    showFrontLabel: true,
  },

  // Step 7: Position Yellow Corners
  no_matching_corners: {
    u: makeFullGrid('U'),
    f: [
      ['L', 'X', 'R'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['B', 'X', 'L'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    showFrontLabel: true,
  },
  two_matching_corners: {
    u: makeFullGrid('U'),
    f: [
      ['F', 'X', 'R'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['B', 'X', 'F'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'matching-left-corners',
    showFrontLabel: true,
  },

  // Step 8: Final Yellow Edges
  solved_face_back: {
    u: makeFullGrid('U'),
    f: [
      ['F', 'L', 'F'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['R', 'F', 'R'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'back-face-solved',
    showFrontLabel: true,
  },
  no_solved_face: {
    u: makeFullGrid('U'),
    f: [
      ['F', 'B', 'F'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['R', 'L', 'R'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'swap-edges',
    showFrontLabel: true,
  },
};
