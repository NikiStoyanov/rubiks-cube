import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LanguageService } from '../../../services/language.service';
import { FACE_COLORS } from '../../../math/group-algebra';
import { FaceName } from '../../../types/cube';

export type CellToken = FaceName | 'X';
export type FaceGrid = [
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
];

export interface CubeDiagramSpec {
  u: FaceGrid;
  f: FaceGrid;
  r: FaceGrid;
  d?: FaceGrid;
  /** Optional corner slot indices on U to highlight (e.g. 'UFR', 'UFL') */
  highlightUFR?: boolean;
  /** Optional visual hint badge inside diagram */
  overlayHint?:
    | 'twist-right'
    | 'twist-front'
    | 'swap-edges'
    | 'turn-u'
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
  /** Subtle 'FRONT' label under Front face to clarify orientation */
  showFrontLabel?: boolean;
}

interface SvgPoly {
  points: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  isMuted: boolean;
}

const MUTED_FILL = '#293548';
const MUTED_STROKE = '#3b4a62';
const ACTIVE_STROKE = '#090d16';

const TOKEN_COLORS: Record<CellToken, string> = {
  U: FACE_COLORS.U,
  D: FACE_COLORS.D,
  F: FACE_COLORS.F,
  B: FACE_COLORS.B,
  L: FACE_COLORS.L,
  R: FACE_COLORS.R,
  X: MUTED_FILL,
};

const FRONT_FACE_TOKEN_MAP: Record<FaceName, Record<FaceName, FaceName>> = {
  F: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
  R: { U: 'U', D: 'D', F: 'R', R: 'B', B: 'L', L: 'F' },
  B: { U: 'U', D: 'D', F: 'B', R: 'L', B: 'F', L: 'R' },
  L: { U: 'U', D: 'D', F: 'L', R: 'F', B: 'R', L: 'B' },
  U: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
  D: { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
};

function remapFaceGrid(grid: FaceGrid, faceMap: Record<FaceName, FaceName>): FaceGrid {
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

const GOAL_SPECS: Record<string, CubeDiagramSpec> = {
  // Stage 1 (Tutorial): White Daisy on Top (U) around Yellow center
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

  // Stage 1/2: White Cross on Bottom (D) matching F & R centers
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

  // Stage 2: First Layer White Corners (Entire Bottom D White + Bottom Row of F/R)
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

  // Stage 3: Middle Layer (Bottom 2 Layers Solved = F2L)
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

  // Stage 4: Yellow Cross on Top (U cross + F2L, top corners/side-edges don't matter yet)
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

  // Stage 6: Full Yellow Face on Top (F2L solved, side colors of U layer don't matter yet)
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

  // Stage 5: Align Yellow Cross Edges with Lateral Centers
  align_yellow_edges: {
    u: [
      ['X', 'U', 'X'],
      ['U', 'U', 'U'],
      ['X', 'U', 'X'],
    ],
    f: [
      ['X', 'F', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'R', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
  },

  // Stage 7: Position Yellow Corners (Full Yellow Face + aligned top corners, F2L solved)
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

  // Stage 7: Orient Yellow Corners (100% Solved Cube!)
  orient_yellow_corners_solved: {
    u: makeFullGrid('U'),
    f: makeFullGrid('F'),
    r: makeFullGrid('R'),
    overlayHint: 'solved',
  },
};

const CASE_SPECS: Record<string, CubeDiagramSpec> = {
  // Daisy Step 1 Cases (Matching Official Rubik's 5-case Daisy chart)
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

  // Step 2 (White Cross) Case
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

  // Step 3 Cases (4 Official Rubik's White Corner Cases)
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

  // Step 4 Cases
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

  // Step 5 Cases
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

  // Step 6 Cases (The Yellow Face - Sune)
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

  // Step 6 Cases (Legacy Solver Alignment)
  adjacent_swap: {
    u: [
      ['X', 'U', 'X'],
      ['U', 'U', 'U'],
      ['X', 'U', 'X'],
    ],
    f: [
      ['X', 'L', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'R', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'swap-edges',
  },
  opposite_swap: {
    u: [
      ['X', 'U', 'X'],
      ['U', 'U', 'U'],
      ['X', 'U', 'X'],
    ],
    f: [
      ['X', 'F', 'X'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['X', 'L', 'X'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    overlayHint: 'swap-edges',
  },
  all_aligned: GOAL_SPECS['align_yellow_edges'],

  // Step 7 Cases (Position Yellow Corners - Left Headlights + Sune)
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

  // Step 7 Cases (Legacy Solver Corner Cycling)
  one_corner_correct: {
    u: [
      ['L', 'U', 'F'],
      ['U', 'U', 'U'],
      ['B', 'U', 'F'],
    ],
    f: [
      ['U', 'F', 'R'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['U', 'R', 'B'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    highlightUFR: true,
  },
  no_corners_correct: {
    u: [
      ['L', 'U', 'F'],
      ['U', 'U', 'U'],
      ['B', 'U', 'L'],
    ],
    f: [
      ['U', 'F', 'B'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['U', 'R', 'R'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
  },

  // Step 8 Cases (Position Yellow Edges - Solved Face at Back)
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

  // Step 8 Cases (Legacy Solver Final Twist)
  yellow_right: {
    u: [
      ['U', 'U', 'U'],
      ['U', 'U', 'U'],
      ['U', 'U', 'F'],
    ],
    f: [
      ['F', 'F', 'R'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['U', 'R', 'R'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    highlightUFR: true,
    overlayHint: 'twist-right',
  },
  yellow_front: {
    u: [
      ['U', 'U', 'U'],
      ['U', 'U', 'U'],
      ['U', 'U', 'R'],
    ],
    f: [
      ['F', 'F', 'U'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['F', 'R', 'R'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    highlightUFR: true,
    overlayHint: 'twist-front',
  },
  next_corner: {
    u: [
      ['U', 'U', 'U'],
      ['U', 'U', 'U'],
      ['L', 'U', 'U'],
    ],
    f: [
      ['U', 'F', 'F'],
      ['F', 'F', 'F'],
      ['F', 'F', 'F'],
    ],
    r: [
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
      ['R', 'R', 'R'],
    ],
    highlightUFR: true,
    overlayHint: 'turn-u',
  },
};

/**
 * Pure Isometric 3D SVG Visual Component for Rubik's Cube Solving Steps and Sub-Cases.
 * Renders geometrically exact 3D isometric projections matching app colors (U=Yellow, D=White, F=Green, R=Red).
 */
@Component({
  selector: 'app-cube-step-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="visual-wrap"
      [class.size-xs]="size() === 'xs'"
      [class.size-sm]="size() === 'sm'"
      [class.size-lg]="size() === 'lg'"
    >
      @if (label()) {
        <span
          class="visual-label"
          [class.is-goal]="mode() === 'goal'"
          [class.is-case]="mode() === 'case'"
        >
          {{ label() }}
        </span>
      }

      <svg
        [attr.viewBox]="spec().d ? '0 0 248 156' : '0 0 176 156'"
        class="cube-svg"
        role="img"
        [attr.aria-label]="label() || stepId()"
      >
        <defs>
          <radialGradient [attr.id]="shadowGradId" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#020617" stop-opacity="0.7" />
            <stop offset="100%" stop-color="#020617" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- Drop Shadow under 3D Cube -->
        <ellipse cx="88" cy="142" rx="48" ry="10" [attr.fill]="'url(#' + shadowGradId + ')'" />

        <!-- Outer Cube Shell (Dark Speedcube Plastic) -->
        <polygon
          [attr.points]="outerHexPoints"
          fill="#090d16"
          stroke="#334155"
          stroke-width="1.4"
          stroke-linejoin="round"
        />

        <!-- U Face Stickers -->
        @for (poly of uPolygons(); track $index) {
          <polygon
            [attr.points]="poly.points"
            [attr.fill]="poly.fill"
            [attr.stroke]="poly.stroke"
            [attr.stroke-width]="poly.strokeWidth"
            stroke-linejoin="round"
          />
        }

        <!-- F Face Stickers -->
        @for (poly of fPolygons(); track $index) {
          <polygon
            [attr.points]="poly.points"
            [attr.fill]="poly.fill"
            [attr.stroke]="poly.stroke"
            [attr.stroke-width]="poly.strokeWidth"
            stroke-linejoin="round"
          />
        }

        <!-- R Face Stickers -->
        @for (poly of rPolygons(); track $index) {
          <polygon
            [attr.points]="poly.points"
            [attr.fill]="poly.fill"
            [attr.stroke]="poly.stroke"
            [attr.stroke-width]="poly.strokeWidth"
            stroke-linejoin="round"
          />
        }

        <!-- Subtle 3D Directional Shading Overlays on F & R -->
        <polygon
          [attr.points]="fFaceOverlayPoints"
          fill="rgba(15, 23, 42, 0.08)"
          pointer-events="none"
        />
        <polygon
          [attr.points]="rFaceOverlayPoints"
          fill="rgba(15, 23, 42, 0.18)"
          pointer-events="none"
        />

        <!-- Inner Isometric Ridge Lines -->
        <path
          [attr.d]="innerRidgePath"
          fill="none"
          stroke="rgba(255, 255, 255, 0.14)"
          stroke-width="0.8"
          stroke-linecap="round"
          pointer-events="none"
        />

        <!-- UFR Highlight Ring when targeting Front-Right-Top corner -->
        @if (spec().highlightUFR) {
          <circle
            cx="88"
            cy="78"
            r="14"
            fill="none"
            stroke="#38bdf8"
            stroke-width="1.5"
            stroke-dasharray="3 2.5"
            opacity="0.9"
            pointer-events="none"
          />
        }

        <!-- Optional Goal Checkmark or Twist Cue -->
        @if (spec().overlayHint === 'solved') {
          <g transform="translate(132, 22)" pointer-events="none">
            <circle cx="0" cy="0" r="10" fill="#10b981" stroke="#0f172a" stroke-width="1.5" />
            <path
              d="M-4 0.5 L-1 3.5 L4.5 -3"
              fill="none"
              stroke="#ffffff"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </g>
        } @else if (spec().overlayHint === 'twist-right' || spec().overlayHint === 'twist-front') {
          <g transform="translate(88, 60)" pointer-events="none">
            <path
              d="M -9 3 A 10 10 0 1 1 8 5"
              fill="none"
              stroke="#38bdf8"
              stroke-width="2"
              stroke-linecap="round"
            />
            <polygon points="9,1 12,7 5,7" fill="#38bdf8" />
          </g>
        } @else if (spec().overlayHint === 'turn-u') {
          <g pointer-events="none">
            <path
              d="M 56 54 Q 72 64 88 54"
              fill="none"
              stroke="#38bdf8"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <polygon points="91,52 84,51 87,58" fill="#38bdf8" />
          </g>
        } @else if (spec().overlayHint === 'daisy-l-prime') {
          <g pointer-events="none">
            <path
              d="M 45 77 Q 50 53 68 41"
              fill="none"
              stroke="#fb923c"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polygon points="71,38 63,40 67,46" fill="#fb923c" />
          </g>
        } @else if (spec().overlayHint === 'daisy-r') {
          <g pointer-events="none">
            <path
              d="M 80 97 Q 95 79 104 62"
              fill="none"
              stroke="#f87171"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polygon points="105,58 99,63 106,66" fill="#f87171" />
          </g>
        } @else if (spec().overlayHint === 'daisy-fr') {
          <g pointer-events="none">
            <path
              d="M 64 76 Q 76 83 78 97"
              fill="none"
              stroke="#4ade80"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <polygon points="79,102 74,95 82,95" fill="#4ade80" />
            <path
              d="M 82 99 Q 96 81 104 62"
              fill="none"
              stroke="#f87171"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <polygon points="105,58 99,63 106,66" fill="#f87171" />
          </g>
        } @else if (spec().overlayHint === 'daisy-fprime-r') {
          <g pointer-events="none">
            <path
              d="M 65 111 Q 75 110 78 104"
              fill="none"
              stroke="#4ade80"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <polygon points="79,100 74,106 82,107" fill="#4ade80" />
            <path
              d="M 82 99 Q 96 81 104 62"
              fill="none"
              stroke="#f87171"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <polygon points="105,58 99,63 106,66" fill="#f87171" />
          </g>
        } @else if (spec().overlayHint === 'daisy-f2') {
          <g pointer-events="none">
            <path
              d="M 62 122 Q 46 92 67 62"
              fill="none"
              stroke="#4ade80"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polygon points="71,58 63,62 69,67" fill="#4ade80" />
          </g>
        } @else if (spec().overlayHint === 'white-left-trigger') {
          <g pointer-events="none">
            <polygon
              points="29,51 35,48 35,66 29,63"
              fill="#f8fafc"
              stroke="#090d16"
              stroke-width="0.9"
              stroke-linejoin="round"
            />
            <path
              d="M 27 65 Q 25 83 34 99"
              fill="none"
              stroke="#fb923c"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <polygon points="36,104 29,98 37,96" fill="#fb923c" />
          </g>
        } @else if (spec().overlayHint === 'white-right-trigger') {
          <g pointer-events="none">
            <path
              d="M 101 82 Q 108 99 101 114"
              fill="none"
              stroke="#f87171"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <polygon points="99,119 98,111 105,114" fill="#f87171" />
          </g>
        } @else if (spec().overlayHint === 'white-bottom-eject') {
          <g pointer-events="none">
            <path
              d="M 101 118 Q 108 100 101 84"
              fill="none"
              stroke="#ef4444"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polygon points="99,79 97,87 105,85" fill="#ef4444" />
          </g>
        } @else if (spec().overlayHint === 'edge-left') {
          <g pointer-events="none">
            <path
              d="M 62 73 Q 52 70 48 80"
              fill="none"
              stroke="#fb923c"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polygon points="44,84 45,76 51,81" fill="#fb923c" />
          </g>
        } @else if (spec().overlayHint === 'edge-right') {
          <g pointer-events="none">
            <path
              d="M 62 73 Q 75 81 78 96"
              fill="none"
              stroke="#f87171"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polygon points="79,101 74,95 82,95" fill="#f87171" />
          </g>
        } @else if (spec().overlayHint === 'edge-eject') {
          <g pointer-events="none">
            <path
              d="M 96 103 Q 106 94 104 79"
              fill="none"
              stroke="#ef4444"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polygon points="104,74 100,81 108,81" fill="#ef4444" />
          </g>
        } @else if (spec().overlayHint === 'corner-yellow-left') {
          <g pointer-events="none">
            <polygon
              points="34,49 23,54 23,67 34,63"
              fill="#eab308"
              stroke="#fef08a"
              stroke-width="1.2"
            />
            <path
              d="M 21 59 L 13 59"
              fill="none"
              stroke="#eab308"
              stroke-width="2"
              stroke-linecap="round"
            />
            <polygon points="10,59 15,56 15,62" fill="#eab308" />
          </g>
        } @else if (spec().overlayHint === 'matching-left-corners') {
          <g pointer-events="none">
            <polygon
              points="36,48 26,42 43,32 53,38"
              [attr.fill]="leftFaceColor()"
              stroke="#f8fafc"
              stroke-width="1.1"
            />
            <polygon
              points="71,28 61,22 78,12 88,18"
              [attr.fill]="leftFaceColor()"
              stroke="#f8fafc"
              stroke-width="1.1"
            />
          </g>
        } @else if (spec().overlayHint === 'back-face-solved') {
          <g transform="translate(128, 22)" pointer-events="none">
            <rect
              x="-18"
              y="-9"
              width="36"
              height="16"
              rx="8"
              fill="#0f172a"
              stroke="#10b981"
              stroke-width="1.2"
            />
            <text
              x="0"
              y="2"
              text-anchor="middle"
              fill="#34d399"
              font-size="6.4"
              font-weight="800"
              font-family="system-ui, sans-serif"
            >
              BACK ✓
            </text>
          </g>
        }

        @if (spec().showFrontLabel) {
          <text
            transform="translate(56, 131) rotate(30)"
            text-anchor="middle"
            fill="#94a3b8"
            font-size="6.4"
            font-weight="800"
            letter-spacing="0.4"
            font-family="system-ui, sans-serif"
            pointer-events="none"
          >
            FRONT FACE
          </text>
        }

        <!-- Bottom Face (D) Inspection Plate for Steps 1 & 2 -->
        @if (spec().d; as dGrid) {
          <!-- Connector from bottom of 3D cube to D inspection box -->
          <path
            d="M 102 126 Q 130 132 152 104"
            fill="none"
            stroke="#38bdf8"
            stroke-width="1.2"
            stroke-dasharray="3 3"
            opacity="0.7"
          />
          <polygon points="154,100 148,105 154,108" fill="#38bdf8" opacity="0.8" />

          <!-- Bottom D Card -->
          <g transform="translate(158, 28)">
            <rect
              x="0"
              y="0"
              width="82"
              height="98"
              rx="10"
              fill="#0f172a"
              stroke="rgba(56, 189, 248, 0.35)"
              stroke-width="1.1"
            />
            <text
              x="41"
              y="14"
              text-anchor="middle"
              fill="#38bdf8"
              font-size="8.5"
              font-weight="700"
              font-family="system-ui, sans-serif"
            >
              {{ bottomPlateTitle() }}
            </text>

            @for (cell of dCells(); track $index) {
              <rect
                [attr.x]="10 + cell.col * 21"
                [attr.y]="22 + cell.row * 21"
                width="19"
                height="19"
                rx="3.5"
                [attr.fill]="cell.fill"
                [attr.stroke]="cell.stroke"
                stroke-width="0.9"
              />
            }
          </g>
        }
      </svg>

      @if (showCaption()) {
        <span class="view-caption">
          {{ viewCaption() }}
        </span>
      }
    </div>
  `,
  styles: `
    :host {
      display: inline-flex;
      max-width: 100%;
    }

    .visual-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(51, 65, 85, 0.75);
      border-radius: 0.85rem;
      padding: var(--cube-visual-padding, 0.5rem 0.65rem);
      width: var(--cube-visual-width, auto);
      max-width: 100%;
      box-sizing: border-box;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.04),
        0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .visual-label {
      font-size: 0.625rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 0.1rem 0.45rem;
      border-radius: 9999px;
      color: #cbd5e1;
      background: rgba(30, 41, 59, 0.85);
    }

    .visual-label.is-goal {
      color: #34d399;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.35);
    }

    .visual-label.is-case {
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.14);
      border: 1px solid rgba(56, 189, 248, 0.35);
    }

    .cube-svg {
      height: var(--cube-svg-height, 112px);
      width: var(--cube-svg-width, auto);
      max-width: 100%;
      display: block;
    }

    .visual-wrap.size-xs {
      padding: 0.2rem 0.35rem;
      border-radius: 0.55rem;
      gap: 0;
    }

    .visual-wrap.size-xs .cube-svg {
      height: var(--cube-svg-height, 42px);
    }

    .visual-wrap.size-sm .cube-svg {
      height: var(--cube-svg-height, 92px);
    }

    .visual-wrap.size-lg .cube-svg {
      height: var(--cube-svg-height, 128px);
    }

    .view-caption {
      font-size: 0.6rem;
      color: #94a3b8;
      font-weight: 600;
      text-align: center;
      line-height: 1.2;
    }
  `,
})
export class CubeStepVisualComponent {
  private readonly languageService = inject(LanguageService);

  readonly stepId = input.required<string>();
  readonly caseId = input<string | undefined>(undefined);
  readonly mode = input<'goal' | 'case'>('goal');
  readonly size = input<'xs' | 'sm' | 'md' | 'lg'>('md');
  readonly frontFace = input<FaceName>('F');
  readonly leftFaceColor = computed<string>(
    () => FACE_COLORS[FRONT_FACE_TOKEN_MAP[this.frontFace()]['L']],
  );
  readonly label = input<string>('');
  readonly showCaption = input<boolean>(true);

  readonly shadowGradId = `cubeShadow-${Math.random().toString(36).slice(2, 8)}`;

  // Isometric geometry centered at UFR = (88, 78) with unit cubie step L = 20
  private readonly cx = 88;
  private readonly cy = 78;
  private readonly L = 20;
  private readonly cos30 = 0.8660254;
  private readonly sin30 = 0.5;

  private readonly eLeft = { x: -this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eRight = { x: this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eDown = { x: 0, y: this.L };

  private pt(leftSteps: number, rightSteps: number, downSteps: number): { x: number; y: number } {
    return {
      x: +(
        this.cx +
        leftSteps * this.eLeft.x +
        rightSteps * this.eRight.x +
        downSteps * this.eDown.x
      ).toFixed(2),
      y: +(
        this.cy +
        leftSteps * this.eLeft.y +
        rightSteps * this.eRight.y +
        downSteps * this.eDown.y
      ).toFixed(2),
    };
  }

  private fmt(p: { x: number; y: number }): string {
    return `${p.x},${p.y}`;
  }

  // Cube silhouette and ridge coordinates
  readonly outerHexPoints = [
    this.pt(3, 3, 0), // UBL (top)
    this.pt(0, 3, 0), // UBR (top-right)
    this.pt(0, 3, 3), // DBR (bottom-right)
    this.pt(0, 0, 3), // DFR (bottom)
    this.pt(3, 0, 3), // DFL (bottom-left)
    this.pt(3, 0, 0), // UFL (top-left)
  ]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly fFaceOverlayPoints = [
    this.pt(3, 0, 0),
    this.pt(0, 0, 0),
    this.pt(0, 0, 3),
    this.pt(3, 0, 3),
  ]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly rFaceOverlayPoints = [
    this.pt(0, 0, 0),
    this.pt(0, 3, 0),
    this.pt(0, 3, 3),
    this.pt(0, 0, 3),
  ]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly innerRidgePath = (() => {
    const c = this.pt(0, 0, 0);
    const ufl = this.pt(3, 0, 0);
    const ubr = this.pt(0, 3, 0);
    const dfr = this.pt(0, 0, 3);
    return `M ${c.x} ${c.y} L ${ufl.x} ${ufl.y} M ${c.x} ${c.y} L ${ubr.x} ${ubr.y} M ${c.x} ${c.y} L ${dfr.x} ${dfr.y}`;
  })();

  readonly spec = computed<CubeDiagramSpec>(() => {
    const baseSpec =
      this.mode() === 'case' && this.caseId() && CASE_SPECS[this.caseId()!]
        ? CASE_SPECS[this.caseId()!]
        : (GOAL_SPECS[this.stepId()] ?? GOAL_SPECS['orient_yellow_corners_solved']);

    const ff = this.frontFace();
    if (
      ff !== 'F' &&
      (this.stepId() === 'white_daisy' ||
        this.stepId() === 'white_cross' ||
        this.stepId() === 'first_layer_corners' ||
        this.stepId() === 'second_layer_edges' ||
        this.stepId() === 'yellow_cross' ||
        this.stepId() === 'yellow_face' ||
        this.stepId() === 'position_yellow_corners' ||
        this.stepId() === 'orient_yellow_corners_solved')
    ) {
      const map = FRONT_FACE_TOKEN_MAP[ff];
      return {
        ...baseSpec,
        u: remapFaceGrid(baseSpec.u, map),
        f: remapFaceGrid(baseSpec.f, map),
        r: remapFaceGrid(baseSpec.r, map),
        d: baseSpec.d ? remapFaceGrid(baseSpec.d, map) : undefined,
      };
    }
    return baseSpec;
  });

  readonly uPolygons = computed<SvgPoly[]>(() => {
    const grid = this.spec().u;
    return this.buildFacePolygons(
      grid,
      this.pt(3, 3, 0),
      { x: -this.eRight.x, y: -this.eRight.y }, // row: Back -> Front
      { x: -this.eLeft.x, y: -this.eLeft.y }, // col: Left -> Right
    );
  });

  readonly fPolygons = computed<SvgPoly[]>(() => {
    const grid = this.spec().f;
    return this.buildFacePolygons(
      grid,
      this.pt(3, 0, 0),
      this.eDown, // row: Top -> Bottom
      { x: -this.eLeft.x, y: -this.eLeft.y }, // col: Left -> Right
    );
  });

  readonly rPolygons = computed<SvgPoly[]>(() => {
    const grid = this.spec().r;
    return this.buildFacePolygons(
      grid,
      this.pt(0, 0, 0),
      this.eDown, // row: Top -> Bottom
      this.eRight, // col: Front -> Back
    );
  });

  readonly dCells = computed(() => {
    const dGrid = this.spec().d;
    if (!dGrid) return [];
    const cells: { row: number; col: number; fill: string; stroke: string }[] = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const token = dGrid[row][col];
        const isMuted = token === 'X';
        cells.push({
          row,
          col,
          fill: TOKEN_COLORS[token],
          stroke: isMuted ? MUTED_STROKE : ACTIVE_STROKE,
        });
      }
    }
    return cells;
  });

  readonly bottomPlateTitle = computed(() =>
    this.languageService.language() === 'bg' ? 'Дъно (D)' : 'Bottom (D)',
  );

  readonly viewCaption = computed(() => {
    const isBg = this.languageService.language() === 'bg';
    if (this.spec().d) {
      return isBg
        ? 'U отгоре · F отпред · R вдясно + Основа D'
        : 'U top · F front · R right + Bottom D';
    }
    return isBg ? 'U отгоре · F отпред · R вдясно' : 'U top · F front · R right';
  });

  private buildFacePolygons(
    grid: FaceGrid,
    origin: { x: number; y: number },
    vRow: { x: number; y: number },
    vCol: { x: number; y: number },
  ): SvgPoly[] {
    const pad = 0.085;
    const polys: SvgPoly[] = [];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const token = grid[r][c];
        const isMuted = token === 'X';
        const r0 = r + pad;
        const r1 = r + 1 - pad;
        const c0 = c + pad;
        const c1 = c + 1 - pad;

        const corner = (rr: number, cc: number) =>
          `${(origin.x + rr * vRow.x + cc * vCol.x).toFixed(2)},${(origin.y + rr * vRow.y + cc * vCol.y).toFixed(2)}`;

        polys.push({
          points: `${corner(r0, c0)} ${corner(r0, c1)} ${corner(r1, c1)} ${corner(r1, c0)}`,
          fill: TOKEN_COLORS[token],
          stroke: isMuted ? MUTED_STROKE : ACTIVE_STROKE,
          strokeWidth: isMuted ? 0.6 : 0.95,
          isMuted,
        });
      }
    }
    return polys;
  }
}
