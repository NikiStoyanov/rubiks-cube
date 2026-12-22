import { type TutorialStepId } from '../../../core/models/cube.models';

export interface TutorialCaseDef {
  readonly id: string;
  readonly algorithm: string;
  readonly setupMoves?: string;
}

export interface TutorialStepDef {
  readonly stepNumber: number;
  readonly id: TutorialStepId;
  readonly algorithm: string;
  readonly setupAlgorithm: string;
  readonly cases: readonly TutorialCaseDef[];
}

export const TUTORIAL_STEPS: readonly TutorialStepDef[] = [
  {
    stepNumber: 1,
    id: 'white_daisy',
    algorithm: "L'",
    setupAlgorithm: "L'",
    cases: [
      { id: 'daisy_left_mid', algorithm: "L'", setupMoves: "L'" },
      { id: 'daisy_right_mid', algorithm: 'R', setupMoves: 'R' },
      { id: 'daisy_top_front', algorithm: 'F R', setupMoves: "R F'" },
      { id: 'daisy_bottom_front', algorithm: "F' R", setupMoves: 'R F' },
      { id: 'daisy_underneath', algorithm: 'F2', setupMoves: '' },
    ],
  },
  {
    stepNumber: 2,
    id: 'white_cross',
    algorithm: 'F2',
    setupAlgorithm: 'F2',
    cases: [{ id: 'daisy', algorithm: 'F2', setupMoves: 'F2' }],
  },
  {
    stepNumber: 3,
    id: 'first_layer_corners',
    algorithm: "R U R'",
    setupAlgorithm: "R U' R'",
    cases: [
      { id: 'white_top_left', algorithm: "L' U' L", setupMoves: "L' U L" },
      { id: 'white_right', algorithm: "R U R'", setupMoves: "R U' R'" },
      { id: 'white_up', algorithm: "R U2 R' U' R U R'", setupMoves: "R U' R' U R U2 R'" },
      {
        id: 'white_bottom',
        algorithm: "R U R'",
        setupMoves: "R U R' U' R U R' U' R U R' U' R U R' U'",
      },
    ],
  },
  {
    stepNumber: 4,
    id: 'second_layer_edges',
    algorithm: "U' L' U' L U F U F'",
    setupAlgorithm: "F U' F' U' L' U L U",
    cases: [
      { id: 'insert_left', algorithm: "U' L' U' L U F U F'", setupMoves: "F U' F' U' L' U L U" },
      { id: 'insert_right', algorithm: "U R U R' U' F' U' F", setupMoves: "F' U F U R U' R' U'" },
      { id: 'stuck_middle', algorithm: "U R U R' U' F' U' F", setupMoves: "F' U F U R U' R' U'" },
    ],
  },
  {
    stepNumber: 5,
    id: 'yellow_cross',
    algorithm: "F R U R' U' F'",
    setupAlgorithm: "F U R U' R' F'",
    cases: [
      {
        id: 'dot',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' U R U' R' F' U2 F U R U' R' F'",
      },
      {
        id: 'l_shape',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' U R U' R' F'",
      },
      {
        id: 'horizontal_line',
        algorithm: "F R U R' U' F'",
        setupMoves: "F U R U' R' F'",
      },
    ],
  },
  {
    stepNumber: 6,
    id: 'yellow_face',
    algorithm: "R U R' U R U2 R'",
    setupAlgorithm: "R U2 R' U' R U' R'",
    cases: [
      {
        id: 'no_corners_yellow',
        algorithm: "R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U R' U' R U' R'",
      },
      {
        id: 'one_corner_yellow',
        algorithm: "R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U' R'",
      },
      {
        id: 'two_corners_yellow',
        algorithm: "R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U R' U' R U R' U' R U' R' U2",
      },
    ],
  },
  {
    stepNumber: 7,
    id: 'position_yellow_corners',
    algorithm: "L' U R U' L U R' R U R' U R U2 R'",
    setupAlgorithm: "R U2 R' U' R U2 L' U R' U' L",
    cases: [
      {
        id: 'no_matching_corners',
        algorithm: "L' U R U' L U R' R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U2 L' U R' U' L U R U2 R' U' R U2 L' U R' U' L",
      },
      {
        id: 'two_matching_corners',
        algorithm: "L' U R U' L U R' R U R' U R U2 R'",
        setupMoves: "R U2 R' U' R U2 L' U R' U' L",
      },
    ],
  },
  {
    stepNumber: 8,
    id: 'orient_yellow_corners_solved',
    algorithm: "F2 U L R' F2 L' R U F2",
    setupAlgorithm: "F2 U' R' L F2 R L' U' F2",
    cases: [
      {
        id: 'solved_face_back',
        algorithm: "F2 U L R' F2 L' R U F2",
        setupMoves: "F2 U' R' L F2 R L' U' F2",
      },
      {
        id: 'no_solved_face',
        algorithm: "F2 U L R' F2 L' R U F2",
        setupMoves: "F2 U L R' F2 L' R U F2 U' F2 U L R' F2 L' R U F2 U",
      },
    ],
  },
];
