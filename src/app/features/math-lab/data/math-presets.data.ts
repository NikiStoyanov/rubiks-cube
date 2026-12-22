import { type AlgorithmPreset, type SubgroupPreset } from '../../../core/models/cube.models';

export const SUBGROUP_PRESETS: readonly SubgroupPreset[] = [
  {
    id: 'full',
    formula: '\\mathcal{G} = \\langle U, D, L, R, F, B \\rangle',
    generators: ['U', 'D', 'L', 'R', 'F', 'B'],
    orderApprox: '43,252,003,274,489,856,000',
  },
  {
    id: 'two_gen',
    formula: '\\langle R, U \\rangle',
    generators: ['R', 'U'],
    orderApprox: '73,483,200',
  },
  {
    id: 'slice',
    formula: '\\langle M, E, S \\rangle',
    generators: ['M', 'E', 'S'],
    orderApprox: '768',
  },
  {
    id: 'squares',
    formula: '\\langle R^2, L^2, U^2, D^2, F^2, B^2 \\rangle',
    generators: ['R2', 'L2', 'U2', 'D2', 'F2', 'B2'],
    orderApprox: '663,552',
  },
  {
    id: 'klein4',
    formula: '\\langle R^2, U^2 \\rangle',
    generators: ['R2', 'U2'],
    orderApprox: '12',
  },
];

export const ALGORITHM_PRESETS: readonly AlgorithmPreset[] = [
  {
    id: 'corner_3cycle',
    category: 'Commutators',
    alg: "R U' L' U R' U' L U",
    order: 3,
  },
  {
    id: 'edge_3cycle',
    category: 'Commutators',
    alg: "M' U2 M U2",
    order: 3,
  },
  {
    id: 'sune',
    category: 'Conjugates',
    alg: "R U R' U R U2 R'",
    order: 6,
  },
  {
    id: 'superflip',
    category: 'Center / Symmetry',
    alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
    order: 2,
  },
  {
    id: 'checkerboard',
    category: 'Center / Symmetry',
    alg: 'R2 L2 U2 D2 F2 B2',
    order: 2,
  },
  {
    id: 'cube_in_cube',
    category: 'Classic Cycles',
    alg: "F L F U' R U F2 L2 U' L' B D' B' L2 U",
    order: 3,
  },
  {
    id: 'ru_cycle',
    category: 'Classic Cycles',
    alg: 'R U',
    order: 105,
  },
];
