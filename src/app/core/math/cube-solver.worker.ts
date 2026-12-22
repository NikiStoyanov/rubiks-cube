/// <reference lib="webworker" />

import { CubeSolver, type SolveResult } from './cube-solver';
import { type CubeState } from '../models/cube.models';

export interface SolverWorkerRequest {
  id: number;
  state: CubeState;
}

export interface SolverWorkerResponse {
  id: number;
  result?: SolveResult;
  error?: string;
}

addEventListener('message', ({ data }: MessageEvent<SolverWorkerRequest>) => {
  try {
    const result = CubeSolver.solve(data.state);
    postMessage({ id: data.id, result } satisfies SolverWorkerResponse);
  } catch (err) {
    postMessage({
      id: data.id,
      error: err instanceof Error ? err.message : 'Solver worker failed',
    } satisfies SolverWorkerResponse);
  }
});
