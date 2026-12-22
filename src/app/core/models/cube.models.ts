// Mathematical and 3D types for Rubik's Cube Group Actions

export type FaceName = 'U' | 'D' | 'F' | 'B' | 'L' | 'R';

export type StandardMove =
  | 'U'
  | "U'"
  | 'U2'
  | 'D'
  | "D'"
  | 'D2'
  | 'F'
  | "F'"
  | 'F2'
  | 'B'
  | "B'"
  | 'B2'
  | 'L'
  | "L'"
  | 'L2'
  | 'R'
  | "R'"
  | 'R2'
  | 'M'
  | "M'"
  | 'M2'
  | 'E'
  | "E'"
  | 'E2'
  | 'S'
  | "S'"
  | 'S2';

export interface PieceCoord {
  x: number; // -1, 0, 1
  y: number; // -1, 0, 1
  z: number; // -1, 0, 1
}

export type PieceType = 'corner' | 'edge' | 'center';

export interface CornerPiece {
  id: number; // 0..7
  name: string; // e.g. "UFR"
  homePos: PieceCoord;
  pos: number; // current position 0..7
  orientation: number; // 0, 1, 2 (clockwise twists)
  faces: FaceName[]; // faces corresponding to orientations [Primary, Secondary, Tertiary]
}

export interface EdgePiece {
  id: number; // 0..11
  name: string; // e.g. "UR"
  homePos: PieceCoord;
  pos: number; // current position 0..11
  orientation: number; // 0, 1 (flipped)
  faces: FaceName[]; // [Primary, Secondary]
}

export interface CenterPiece {
  id: number; // 0..5
  name: FaceName; // 'U', 'D', 'F', 'B', 'L', 'R'
  homePos: PieceCoord;
}

export interface CubeState {
  corners: CornerPiece[];
  edges: EdgePiece[];
  centers: CenterPiece[];
}

export interface DisjointCycle {
  elements: string[];
  orientations?: number[];
  length: number;
}

export interface MoveAnalysis {
  move: string;
  cornerCycles: DisjointCycle[];
  edgeCycles: DisjointCycle[];
  parity: 'even' | 'odd';
  order: number;
  fixedCorners: string[];
  fixedEdges: string[];
  affectedCorners: string[];
  affectedEdges: string[];
}

export type CycleFilter = 'all' | 'corners' | 'edges';

export type CycleAnalysisScope = 'cumulative' | 'last';

export type ViewMode = '3d' | '2d';

export type AppPage =
  | 'home'
  | 'tutorial'
  | 'custom'
  | 'math'
  | 'validator'
  | 'solve'
  | 'share'
  | 'settings'
  | 'shortcuts';

export type MathLabTab = 'orbit' | 'stabilizer' | 'cycles' | 'commutator' | 'order' | 'subgroups';

export type TutorialStepId =
  | 'white_daisy'
  | 'white_cross'
  | 'first_layer_corners'
  | 'second_layer_edges'
  | 'yellow_cross'
  | 'yellow_face'
  | 'position_yellow_corners'
  | 'orient_yellow_corners_solved';

export interface Facelet2D {
  face: FaceName;
  row: number;
  col: number;
  color: string;
  pieceType: PieceType;
  pieceId: number;
  name?: string;
}

export type Net2DFaces = Record<FaceName, Facelet2D[][]>;

export type SubgroupId = 'full' | 'two_gen' | 'slice' | 'squares' | 'klein4';

export interface SubgroupPreset {
  id: SubgroupId;
  formula: string;
  generators: readonly StandardMove[];
  orderApprox: string;
}

export type AlgorithmPresetId =
  | 'corner_3cycle'
  | 'edge_3cycle'
  | 'sune'
  | 'superflip'
  | 'checkerboard'
  | 'cube_in_cube'
  | 'ru_cycle';

export interface AlgorithmPreset {
  id: AlgorithmPresetId;
  category: 'Commutators' | 'Conjugates' | 'Center / Symmetry' | 'Classic Cycles';
  alg: string;
  order: number;
}

export type ReconstructionError =
  | { code: 'MISSING_FACE'; face: FaceName }
  | { code: 'INVALID_COLOR_COUNT'; face: FaceName; count: number }
  | { code: 'CORNER_UNIDENTIFIED'; slotName: string }
  | { code: 'CORNER_DUPLICATE_COLORS'; slotName: string; faces: [FaceName, FaceName, FaceName] }
  | { code: 'CORNER_IMPOSSIBLE_COLORS'; slotName: string; faces: [FaceName, FaceName, FaceName] }
  | {
      code: 'CORNER_MIRRORED';
      slotName: string;
      pieceName: string;
      faces: [FaceName, FaceName, FaceName];
    }
  | { code: 'CORNER_DUPLICATE_PIECE'; slotName: string; pieceName: string }
  | { code: 'EDGE_UNIDENTIFIED'; slotName: string }
  | { code: 'EDGE_DUPLICATE_COLORS'; slotName: string; faces: [FaceName, FaceName] }
  | { code: 'EDGE_IMPOSSIBLE_COLORS'; slotName: string; faces: [FaceName, FaceName] }
  | { code: 'EDGE_DUPLICATE_PIECE'; slotName: string; pieceName: string };
