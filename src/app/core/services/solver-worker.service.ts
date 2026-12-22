import { DestroyRef, Injectable, NgZone, inject } from '@angular/core';
import { CubeSolver, type SolveResult } from '../math/cube-solver';
import { type SolverWorkerRequest, type SolverWorkerResponse } from '../math/cube-solver.worker';
import { type CubeState } from '../models/cube.models';

export interface SolveHandle {
  cancel: () => void;
}

/**
 * Executes the 8-stage CubeSolver off the main UI thread via a dedicated Web Worker
 * in browsers, falling back to a cancellable timer in Workerless test/SSR runtimes.
 */
@Injectable({
  providedIn: 'root',
})
export class SolverWorkerService {
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private worker: Worker | null = null;
  private nextRequestId = 1;
  private readonly pending = new Map<
    number,
    {
      state: CubeState;
      onSuccess: (result: SolveResult) => void;
      onError?: (err: unknown) => void;
    }
  >();

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.terminateWorker();
    });
  }

  solveAsync(
    state: CubeState,
    onSuccess: (result: SolveResult) => void,
    onError?: (err: unknown) => void,
  ): SolveHandle {
    const requestId = this.nextRequestId++;

    if (typeof Worker !== 'undefined') {
      try {
        const worker = this.ensureWorker();
        this.pending.set(requestId, { state, onSuccess, onError });
        worker.postMessage({ id: requestId, state } satisfies SolverWorkerRequest);

        return {
          cancel: () => {
            this.pending.delete(requestId);
          },
        };
      } catch {
        this.terminateWorker();
      }
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      try {
        const result = CubeSolver.solve(state);
        onSuccess(result);
      } catch (err) {
        onError?.(err);
      }
    }, 140);

    return {
      cancel: () => {
        cancelled = true;
        clearTimeout(timer);
      },
    };
  }

  private ensureWorker(): Worker {
    if (this.worker) {
      return this.worker;
    }

    const worker = new Worker(new URL('../math/cube-solver.worker', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent<SolverWorkerResponse>) => {
      const { id, result, error } = event.data;
      const entry = this.pending.get(id);
      if (!entry) return;
      this.pending.delete(id);

      this.ngZone.run(() => {
        if (result) {
          entry.onSuccess(result);
        } else {
          entry.onError?.(new Error(error || 'Solver worker returned empty result'));
        }
      });
    };

    worker.onerror = () => {
      const queued = [...this.pending.entries()];
      this.pending.clear();
      this.terminateWorker();

      this.ngZone.run(() => {
        for (const [, entry] of queued) {
          try {
            entry.onSuccess(CubeSolver.solve(entry.state));
          } catch (err) {
            entry.onError?.(err);
          }
        }
      });
    };

    this.worker = worker;
    return worker;
  }

  private terminateWorker(): void {
    this.pending.clear();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
