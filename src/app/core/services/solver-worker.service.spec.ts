import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SolverWorkerService } from './solver-worker.service';
import { RubikGroupAlgebra } from '../math/group-algebra';
import { CubeSolver, type SolveResult } from '../math/cube-solver';
import { type SolverWorkerRequest, type SolverWorkerResponse } from '../math/cube-solver.worker';

describe('SolverWorkerService', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('solves via timer fallback when Web Workers are unavailable and supports cancel()', () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    const service = TestBed.inject(SolverWorkerService);
    const scrambled = RubikGroupAlgebra.applyAlgorithm(
      RubikGroupAlgebra.createIdentityState(),
      RubikGroupAlgebra.parseAlgorithm("R U R' F'"),
    );

    const onSuccess = vi.fn<(r: SolveResult) => void>();
    const handle = service.solveAsync(scrambled, onSuccess);
    handle.cancel();
    vi.advanceTimersByTime(200);
    expect(onSuccess).not.toHaveBeenCalled();

    service.solveAsync(scrambled, onSuccess);
    vi.advanceTimersByTime(200);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess.mock.calls[0]?.[0].isValid).toBe(true);
  });

  it('dispatches solve requests to Web Worker, handles worker errors, and terminates on destroy', () => {
    const workers: MockWorker[] = [];

    class MockWorker {
      onmessage: ((e: MessageEvent<SolverWorkerResponse>) => void) | null = null;
      onerror: (() => void) | null = null;
      terminate = vi.fn();
      postMessage = vi.fn((req: SolverWorkerRequest) => {
        const result = CubeSolver.solve(req.state);
        this.onmessage?.({
          data: { id: req.id, result },
        } as MessageEvent<SolverWorkerResponse>);
      });

      constructor() {
        workers.push(this);
      }
    }

    vi.stubGlobal('Worker', MockWorker);
    TestBed.configureTestingModule({});
    const service = TestBed.inject(SolverWorkerService);
    const scrambled = RubikGroupAlgebra.applyAlgorithm(
      RubikGroupAlgebra.createIdentityState(),
      RubikGroupAlgebra.parseAlgorithm("R U R'"),
    );

    const onSuccess = vi.fn<(r: SolveResult) => void>();
    service.solveAsync(scrambled, onSuccess);

    expect(workers.length).toBe(1);
    expect(workers[0].postMessage).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess.mock.calls[0]?.[0].isValid).toBe(true);

    // Worker error falls back to synchronous solve on queued items
    workers[0].postMessage.mockImplementationOnce(() => {});
    const onFallback = vi.fn<(r: SolveResult) => void>();
    service.solveAsync(scrambled, onFallback);
    workers[0].onerror?.();
    expect(onFallback).toHaveBeenCalledTimes(1);
    expect(workers[0].terminate).toHaveBeenCalledTimes(1);
  });
});
