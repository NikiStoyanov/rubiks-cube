import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { LanguageService } from '../../../services/language.service';
import { FACE_COLORS } from '../../../math/group-algebra';
import { FaceName } from '../../../types/cube';

export type CellToken = FaceName | 'X';
export type FaceGrid = [
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
  [CellToken, CellToken, CellToken],
];

export type MoveVisualVariant =
  | 'move'
  | 'hold-home'
  | 'hold-daisy'
  | 'hold-solve'
  | 'clock-cw'
  | 'clock-ccw'
  | 'clock-double';

interface SvgPoly {
  points: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

interface MoveVisualDef {
  u: FaceGrid;
  f: FaceGrid;
  r: FaceGrid;
  arrowKind?: string;
  accent: string;
  faceLabels?: boolean;
  rimSide?: 'left' | 'bottom' | 'back';
  rimColor?: string;
}

interface AxisTurnConfig {
  axis: 'x' | 'y' | 'z';
  sliceCoord: -1 | 0 | 1;
  targetAngleRad: number;
}

const MUTED_FILL = '#293548';
const MUTED_STROKE = '#3b4a62';
const ACTIVE_STROKE = '#090d16';
const BODY_PLASTIC_FILL = '#090d16';
const BODY_PLASTIC_STROKE = '#1e293b';

const TOKEN_COLORS: Record<CellToken, string> = {
  U: FACE_COLORS.U,
  D: FACE_COLORS.D,
  F: FACE_COLORS.F,
  B: FACE_COLORS.B,
  L: FACE_COLORS.L,
  R: FACE_COLORS.R,
  X: MUTED_FILL,
};

const AXIS_TURN_CONFIGS: Record<string, AxisTurnConfig> = {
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

const MOVE_DEFS: Record<string, MoveVisualDef> = {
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

const VARIANT_DEFS: Record<Exclude<MoveVisualVariant, 'move'>, MoveVisualDef> = {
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

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const CUBIE_BODY_FACES: readonly {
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

function rotatePoint(v: Vec3, axis: 'x' | 'y' | 'z', angle: number): Vec3 {
  if (angle === 0) return v;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (axis === 'x') {
    return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c };
  }
  if (axis === 'y') {
    return { x: v.z * s + v.x * c, y: v.y, z: v.z * c - v.x * s };
  }
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Pure Isometric 3D SVG Preview Component for individual cube moves, grip orientation, and turn rules.
 * Supports smooth hover-driven 3D slice rotation previews without modifying global cube state.
 */
@Component({
  selector: 'app-cube-move-visual',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="move-visual-box" [class.size-md]="size() === 'md'" [class.is-previewing]="previewActive()">
      <svg
        viewBox="0 0 176 156"
        class="move-svg"
        role="img"
        [attr.aria-label]="variant() === 'move' ? move() : variant()"
      >
        <defs>
          <radialGradient [attr.id]="shadowId" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#020617" stop-opacity="0.7" />
            <stop offset="100%" stop-color="#020617" stop-opacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="88" cy="142" rx="46" ry="9" [attr.fill]="'url(#' + shadowId + ')'" />

        @if (animatedSlicePolygons(); as animPolys) {
          <!-- Live Hover 3D Animated Slice Rotation (Painter's Slab Depth Sort, Zero Cube State Mutation) -->
          @for (poly of animPolys; track $index) {
            <polygon
              [attr.points]="poly.points"
              [attr.fill]="poly.fill"
              [attr.stroke]="poly.stroke"
              [attr.stroke-width]="poly.strokeWidth"
              stroke-linejoin="round"
            />
          }
        } @else {
          <!-- Subtle Opposite Side Rim Glow when moving L, D, or B -->
          @if (def().rimSide === 'left') {
            <polyline
              points="35,47 35,109 87,139"
              fill="none"
              [attr.stroke]="def().rimColor"
              stroke-width="3.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.85"
            />
          } @else if (def().rimSide === 'bottom') {
            <polyline
              points="36,110 88,140 140,110"
              fill="none"
              [attr.stroke]="def().rimColor"
              stroke-width="3.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.9"
            />
          } @else if (def().rimSide === 'back') {
            <polyline
              points="36,47 88,17 141,47 141,108"
              fill="none"
              [attr.stroke]="def().rimColor"
              stroke-width="3.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.85"
            />
          }

          <polygon
            [attr.points]="outerHexPoints"
            fill="#090d16"
            stroke="#334155"
            stroke-width="1.3"
            stroke-linejoin="round"
          />

          @for (poly of uPolygons(); track $index) {
            <polygon
              [attr.points]="poly.points"
              [attr.fill]="poly.fill"
              [attr.stroke]="poly.stroke"
              [attr.stroke-width]="poly.strokeWidth"
              stroke-linejoin="round"
            />
          }

          @for (poly of fPolygons(); track $index) {
            <polygon
              [attr.points]="poly.points"
              [attr.fill]="poly.fill"
              [attr.stroke]="poly.stroke"
              [attr.stroke-width]="poly.strokeWidth"
              stroke-linejoin="round"
            />
          }

          @for (poly of rPolygons(); track $index) {
            <polygon
              [attr.points]="poly.points"
              [attr.fill]="poly.fill"
              [attr.stroke]="poly.stroke"
              [attr.stroke-width]="poly.strokeWidth"
              stroke-linejoin="round"
            />
          }

          <polygon [attr.points]="fFaceOverlayPoints" fill="rgba(15, 23, 42, 0.08)" pointer-events="none" />
          <polygon [attr.points]="rFaceOverlayPoints" fill="rgba(15, 23, 42, 0.18)" pointer-events="none" />
          <path
            [attr.d]="innerRidgePath"
            fill="none"
            stroke="rgba(255, 255, 255, 0.16)"
            stroke-width="0.9"
            stroke-linecap="round"
            pointer-events="none"
          />
        }

        <!-- Orientation / Hold Labels for Grip Cards -->
        @if (def().faceLabels) {
          <g pointer-events="none" font-family="system-ui, sans-serif" font-weight="900" text-anchor="middle">
            <rect x="78" y="39" width="20" height="16" rx="4" fill="rgba(15,23,42,0.85)" stroke="#facc15" stroke-width="1" />
            <text x="88" y="50.5" fill="#facc15" font-size="10">U</text>

            <rect x="52" y="84" width="20" height="16" rx="4" fill="rgba(15,23,42,0.85)" stroke="#4ade80" stroke-width="1" />
            <text x="62" y="95.5" fill="#4ade80" font-size="10">F</text>

            <rect x="104" y="84" width="20" height="16" rx="4" fill="rgba(15,23,42,0.85)" stroke="#f87171" stroke-width="1" />
            <text x="114" y="95.5" fill="#f87171" font-size="10">R</text>

            <text x="20" y="79" fill="#fb923c" font-size="9">← L</text>
            <text x="152" y="42" fill="#60a5fa" font-size="9">B ↗</text>
            <text x="88" y="150" fill="#e2e8f0" font-size="9">D ↓ ({{ isBg() ? 'Долу' : 'Bottom' }})</text>
          </g>
        }

        @if (variant() === 'hold-daisy' || variant() === 'hold-solve') {
          <text
            transform="translate(56, 132) rotate(30)"
            text-anchor="middle"
            fill="#cbd5e1"
            font-size="6.8"
            font-weight="800"
            font-family="system-ui, sans-serif"
            pointer-events="none"
          >
            FRONT FACE
          </text>
          <text x="88" y="150" text-anchor="middle" fill="#cbd5e1" font-size="8.2" font-weight="700" font-family="system-ui, sans-serif">
            {{ variant() === 'hold-daisy' ? (isBg() ? 'U = Жълт · D = Бял' : 'U = Yellow · D = White') : (isBg() ? 'Дъно D = Бяло' : 'Bottom D = White') }}
          </text>
        }

        <!-- Crisp 3D Directional Rotation Arrows per Move -->
        <g [attr.opacity]="animatedSlicePolygons() ? 0.65 : 1" pointer-events="none">
          @switch (def().arrowKind) {
          @case ('R') {
            <g pointer-events="none">
              <path d="M 80 113 Q 78 78 106 52" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" opacity="0.22" />
              <path d="M 80 113 Q 78 78 106 52" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="110,48 100,51 106,58" fill="#38bdf8" />
            </g>
          }
          @case ("R'") {
            <g pointer-events="none">
              <path d="M 106 52 Q 78 78 80 113" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" opacity="0.22" />
              <path d="M 106 52 Q 78 78 80 113" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="80,119 75,110 84,110" fill="#38bdf8" />
            </g>
          }
          @case ('R2') {
            <g pointer-events="none">
              <path d="M 105 55 Q 78 78 80 109" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="109,50 100,53 105,59" fill="#38bdf8" />
              <polygon points="80,116 75,107 84,107" fill="#38bdf8" />
            </g>
          }

          @case ('L') {
            <g pointer-events="none">
              <path d="M 70 37 Q 45 62 45 97" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" opacity="0.22" />
              <path d="M 70 37 Q 45 62 45 97" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="45,103 40,94 50,94" fill="#38bdf8" />
            </g>
          }
          @case ("L'") {
            <g pointer-events="none">
              <path d="M 45 97 Q 45 62 70 37" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" opacity="0.22" />
              <path d="M 45 97 Q 45 62 70 37" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="74,34 65,36 70,42" fill="#38bdf8" />
            </g>
          }
          @case ('L2') {
            <g pointer-events="none">
              <path d="M 69 40 Q 45 62 45 93" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="73,35 64,38 69,44" fill="#38bdf8" />
              <polygon points="45,100 40,91 50,91" fill="#38bdf8" />
            </g>
          }

          @case ('U') {
            <g pointer-events="none">
              <path d="M 122 65 Q 88 86 54 65" fill="none" stroke="#090d16" stroke-width="4.8" stroke-linecap="round" opacity="0.55" />
              <path d="M 122 65 Q 88 86 54 65" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="49,62 54,70 59,63" fill="#38bdf8" />
            </g>
          }
          @case ("U'") {
            <g pointer-events="none">
              <path d="M 54 65 Q 88 86 122 65" fill="none" stroke="#090d16" stroke-width="4.8" stroke-linecap="round" opacity="0.55" />
              <path d="M 54 65 Q 88 86 122 65" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="127,62 117,63 122,70" fill="#38bdf8" />
            </g>
          }
          @case ('U2') {
            <g pointer-events="none">
              <path d="M 118 65 Q 88 85 58 65" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="52,61 57,69 62,62" fill="#38bdf8" />
              <polygon points="124,61 114,62 119,69" fill="#38bdf8" />
            </g>
          }

          @case ('D') {
            <g pointer-events="none">
              <path d="M 54 114 Q 88 134 122 114" fill="none" stroke="#090d16" stroke-width="4.8" stroke-linecap="round" opacity="0.6" />
              <path d="M 54 114 Q 88 134 122 114" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="127,111 117,112 122,119" fill="#38bdf8" />
            </g>
          }
          @case ("D'") {
            <g pointer-events="none">
              <path d="M 122 114 Q 88 134 54 114" fill="none" stroke="#090d16" stroke-width="4.8" stroke-linecap="round" opacity="0.6" />
              <path d="M 122 114 Q 88 134 54 114" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="49,111 54,119 59,112" fill="#38bdf8" />
            </g>
          }
          @case ('D2') {
            <g pointer-events="none">
              <path d="M 58 115 Q 88 133 118 115" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="52,112 57,119 62,113" fill="#38bdf8" />
              <polygon points="124,112 114,113 119,119" fill="#38bdf8" />
            </g>
          }

          @case ('F') {
            <g pointer-events="none">
              <path d="M 50 75 A 15 17 0 1 1 56 105" fill="none" stroke="#090d16" stroke-width="4.8" stroke-linecap="round" opacity="0.55" />
              <path d="M 50 75 A 15 17 0 1 1 56 105" fill="none" [attr.stroke]="def().accent" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="51,107 55,99 61,105" [attr.fill]="def().accent" />
            </g>
          }
          @case ("F'") {
            <g pointer-events="none">
              <path d="M 56 105 A 15 17 0 1 0 50 75" fill="none" stroke="#090d16" stroke-width="4.8" stroke-linecap="round" opacity="0.55" />
              <path d="M 56 105 A 15 17 0 1 0 50 75" fill="none" [attr.stroke]="def().accent" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="46,74 54,71 53,79" [attr.fill]="def().accent" />
            </g>
          }
          @case ('F2') {
            <g pointer-events="none">
              <path d="M 48 80 A 15 17 0 1 1 70 101" fill="none" stroke="#090d16" stroke-width="4.8" stroke-linecap="round" opacity="0.55" />
              <path d="M 48 80 A 15 17 0 1 1 70 101" fill="none" [attr.stroke]="def().accent" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="67,106 69,97 75,102" [attr.fill]="def().accent" />
              <polygon points="45,76 53,77 48,84" [attr.fill]="def().accent" />
            </g>
          }

          @case ('B') {
            <g pointer-events="none">
              <path d="M 129 97 Q 130 52 94 27" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.6" />
              <path d="M 129 97 Q 130 52 94 27" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="89,24 93,32 98,25" fill="#38bdf8" />
            </g>
          }
          @case ("B'") {
            <g pointer-events="none">
              <path d="M 94 27 Q 130 52 129 97" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.6" />
              <path d="M 94 27 Q 130 52 129 97" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="129,103 124,94 134,94" fill="#38bdf8" />
            </g>
          }
          @case ('B2') {
            <g pointer-events="none">
              <path d="M 129 92 Q 130 52 98 29" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="93,26 97,34 102,27" fill="#38bdf8" />
              <polygon points="129,99 124,90 134,90" fill="#38bdf8" />
            </g>
          }

          @case ('M') {
            <g pointer-events="none">
              <path d="M 88 46 Q 63 70 62 106" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.55" />
              <path d="M 88 46 Q 63 70 62 106" fill="none" stroke="#e9d5ff" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="62,113 57,104 67,104" fill="#e9d5ff" />
            </g>
          }
          @case ("M'") {
            <g pointer-events="none">
              <path d="M 62 106 Q 63 70 88 46" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.55" />
              <path d="M 62 106 Q 63 70 88 46" fill="none" stroke="#e9d5ff" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="92,42 83,45 89,51" fill="#e9d5ff" />
            </g>
          }
          @case ('E') {
            <g pointer-events="none">
              <path d="M 52 93 Q 88 113 124 93" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.55" />
              <path d="M 52 93 Q 88 113 124 93" fill="none" stroke="#e9d5ff" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="129,90 119,91 124,98" fill="#e9d5ff" />
            </g>
          }
          @case ("E'") {
            <g pointer-events="none">
              <path d="M 124 93 Q 88 113 52 93" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.55" />
              <path d="M 124 93 Q 88 113 52 93" fill="none" stroke="#e9d5ff" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="47,90 52,98 57,91" fill="#e9d5ff" />
            </g>
          }
          @case ('S') {
            <g pointer-events="none">
              <path d="M 73 41 Q 104 54 106 94" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.55" />
              <path d="M 73 41 Q 104 54 106 94" fill="none" stroke="#e9d5ff" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="106,100 101,91 111,91" fill="#e9d5ff" />
            </g>
          }
          @case ("S'") {
            <g pointer-events="none">
              <path d="M 106 94 Q 104 54 73 41" fill="none" stroke="#090d16" stroke-width="4.6" stroke-linecap="round" opacity="0.55" />
              <path d="M 106 94 Q 104 54 73 41" fill="none" stroke="#e9d5ff" stroke-width="2.6" stroke-linecap="round" />
              <polygon points="68,39 74,47 78,39" fill="#e9d5ff" />
            </g>
          }
          }
        </g>
      </svg>
    </div>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    .move-visual-box {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(2, 6, 23, 0.72);
      border: 1px solid rgba(51, 65, 85, 0.7);
      border-radius: 0.75rem;
      padding: 0.25rem 0.35rem;
      transition: border-color 0.18s ease, box-shadow 0.18s ease;
    }

    .move-visual-box.is-previewing {
      border-color: rgba(56, 189, 248, 0.85);
      box-shadow: 0 0 14px rgba(56, 189, 248, 0.28);
    }

    .move-svg {
      height: 82px;
      width: auto;
      display: block;
    }

    .move-visual-box.size-md .move-svg {
      height: 112px;
    }
  `,
})
export class CubeMoveVisualComponent {
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly move = input<string>('R');
  readonly variant = input<MoveVisualVariant>('move');
  readonly size = input<'sm' | 'md'>('sm');
  readonly previewActive = input<boolean>(false);

  readonly isBg = computed(() => this.languageService.language() === 'bg');
  readonly shadowId = `mvShadow-${Math.random().toString(36).slice(2, 8)}`;
  readonly currentAngleRad = signal<number>(0);

  private readonly cx = 88;
  private readonly cy = 78;
  private readonly L = 20;
  private readonly cos30 = 0.8660254;
  private readonly sin30 = 0.5;
  private readonly eLeft = { x: -this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eRight = { x: this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eDown = { x: 0, y: this.L };

  private rafId: number | null = null;
  private animStartMs = 0;

  constructor() {
    effect(() => {
      const active = this.previewActive();
      const v = this.variant();
      const moveKey = this.move();

      untracked(() => this.stopHoverLoop());

      if (!active || v !== 'move') {
        this.currentAngleRad.set(0);
        return;
      }

      const turnCfg = AXIS_TURN_CONFIGS[moveKey];
      if (!turnCfg || typeof requestAnimationFrame === 'undefined') {
        this.currentAngleRad.set(0);
        return;
      }

      this.animStartMs = performance.now();
      const loopDurationMs = 1500;

      const tick = (now: number) => {
        const elapsed = (now - this.animStartMs) % loopDurationMs;
        // 0..760ms immediate smooth rotate 0->target, 760..1300ms hold turned result, 1300..1500ms ease back
        let progress = 0;
        if (elapsed < 760) {
          progress = easeInOutCubic(elapsed / 760);
        } else if (elapsed < 1300) {
          progress = 1;
        } else {
          progress = 1 - easeInOutCubic((elapsed - 1300) / 200);
        }

        this.currentAngleRad.set(turnCfg.targetAngleRad * progress);
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
    });

    this.destroyRef.onDestroy(() => this.stopHoverLoop());
  }

  private stopHoverLoop(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private pt(leftSteps: number, rightSteps: number, downSteps: number): { x: number; y: number } {
    return {
      x: +(this.cx + leftSteps * this.eLeft.x + rightSteps * this.eRight.x + downSteps * this.eDown.x).toFixed(2),
      y: +(this.cy + leftSteps * this.eLeft.y + rightSteps * this.eRight.y + downSteps * this.eDown.y).toFixed(2),
    };
  }

  private fmt(p: { x: number; y: number }): string {
    return `${p.x},${p.y}`;
  }

  readonly outerHexPoints = [
    this.pt(3, 3, 0),
    this.pt(0, 3, 0),
    this.pt(0, 3, 3),
    this.pt(0, 0, 3),
    this.pt(3, 0, 3),
    this.pt(3, 0, 0),
  ]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly fFaceOverlayPoints = [this.pt(3, 0, 0), this.pt(0, 0, 0), this.pt(0, 0, 3), this.pt(3, 0, 3)]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly rFaceOverlayPoints = [this.pt(0, 0, 0), this.pt(0, 3, 0), this.pt(0, 3, 3), this.pt(0, 0, 3)]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly innerRidgePath = (() => {
    const c = this.pt(0, 0, 0);
    const ufl = this.pt(3, 0, 0);
    const ubr = this.pt(0, 3, 0);
    const dfr = this.pt(0, 0, 3);
    return `M ${c.x} ${c.y} L ${ufl.x} ${ufl.y} M ${c.x} ${c.y} L ${ubr.x} ${ubr.y} M ${c.x} ${c.y} L ${dfr.x} ${dfr.y}`;
  })();

  readonly def = computed<MoveVisualDef>(() => {
    const v = this.variant();
    if (v !== 'move') {
      return VARIANT_DEFS[v];
    }
    return MOVE_DEFS[this.move()] ?? MOVE_DEFS['R'];
  });

  readonly animatedSlicePolygons = computed<SvgPoly[] | null>(() => {
    const angle = this.currentAngleRad();
    if (this.variant() !== 'move' || Math.abs(angle) < 0.005) {
      return null;
    }

    const turnCfg = AXIS_TURN_CONFIGS[this.move()];
    if (!turnCfg) return null;

    return this.buildAnimated3DSlicePolys(turnCfg, angle);
  });

  readonly uPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(
      this.def().u,
      this.pt(3, 3, 0),
      { x: -this.eRight.x, y: -this.eRight.y },
      { x: -this.eLeft.x, y: -this.eLeft.y }
    )
  );

  readonly fPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(this.def().f, this.pt(3, 0, 0), this.eDown, { x: -this.eLeft.x, y: -this.eLeft.y })
  );

  readonly rPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(this.def().r, this.pt(0, 0, 0), this.eDown, this.eRight)
  );

  /**
   * Builds exact back-to-front slab-sorted 3D isometric polygons for all 27 cubies with the active slice rotated by `angle`.
   */
  buildAnimated3DSlicePolys(cfg: AxisTurnConfig, angle: number): SvgPoly[] {
    interface DepthPoly extends SvgPoly {
      slab: number;
      cubieDepth: number;
      faceDepth: number;
      isSticker: number;
    }

    const polys: DepthPoly[] = [];
    const hx = this.L * this.cos30;
    const hy = this.L * this.sin30;

    const projectVerts = (verts: readonly Vec3[], ix: number, iy: number, iz: number, theta: number) => {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      const pts: string[] = [];

      for (const localV of verts) {
        const wp = rotatePoint({ x: ix + localV.x, y: iy + localV.y, z: iz + localV.z }, cfg.axis, theta);
        cx += wp.x;
        cy += wp.y;
        cz += wp.z;
        const sx = (this.cx + hx * (wp.x - wp.z)).toFixed(2);
        const sy = (this.cy + hy * (wp.x + wp.z) - this.L * wp.y).toFixed(2);
        pts.push(`${sx},${sy}`);
      }

      return { points: pts.join(' '), depth: (cx + cy + cz) * 0.25 };
    };

    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const slab = cfg.axis === 'x' ? ix : cfg.axis === 'y' ? iy : iz;
          const inSlice = slab === cfg.sliceCoord;
          const theta = inSlice ? angle : 0;

          // Compute exact post-rotation cubie center depth so rotated front pieces always draw over back pieces
          const rotCenter = rotatePoint({ x: ix, y: iy, z: iz }, cfg.axis, theta);
          const cubieDepth = rotCenter.x + rotCenter.y + rotCenter.z;

          for (const fd of CUBIE_BODY_FACES) {
            const rotNormal = rotatePoint(fd.normal, cfg.axis, theta);
            if (rotNormal.x + rotNormal.y + rotNormal.z <= 0.01) continue;

            const isExt = fd.isExterior(ix, iy, iz);
            const body = projectVerts(fd.bodyVerts, ix, iy, iz, theta);

            polys.push({
              points: body.points,
              fill: BODY_PLASTIC_FILL,
              stroke: BODY_PLASTIC_STROKE,
              strokeWidth: 0.45,
              slab,
              cubieDepth,
              faceDepth: body.depth,
              isSticker: 0,
            });

            if (isExt) {
              const sticker = projectVerts(fd.stickerVerts, ix, iy, iz, theta);
              polys.push({
                points: sticker.points,
                fill: inSlice ? FACE_COLORS[fd.face] : MUTED_FILL,
                stroke: inSlice ? ACTIVE_STROKE : MUTED_STROKE,
                strokeWidth: inSlice ? 0.75 : 0.55,
                slab,
                cubieDepth,
                faceDepth: sticker.depth,
                isSticker: 1,
              });
            }
          }
        }
      }
    }

    polys.sort(
      (a, b) =>
        a.slab - b.slab ||
        a.cubieDepth - b.cubieDepth ||
        a.faceDepth - b.faceDepth ||
        a.isSticker - b.isSticker
    );
    return polys;
  }

  private buildFacePolygons(
    grid: FaceGrid,
    origin: { x: number; y: number },
    vRow: { x: number; y: number },
    vCol: { x: number; y: number }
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
        });
      }
    }
    return polys;
  }
}
