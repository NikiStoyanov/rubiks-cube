import { DisjointCycle } from '../models/cube.models';

/**
 * Pure mathematical Permutation class representing an element of the symmetric group S_n.
 * Implements bijection validation, group action, disjoint cycle decomposition, parity, and gcd/lcm.
 */
export class Permutation {
  /**
   * @param mapping Array where mapping[i] is the target image of element i (0-indexed).
   */
  constructor(public readonly mapping: readonly number[]) {
    if (!Permutation.isValid(mapping)) {
      throw new Error(`Invalid permutation mapping: [${mapping.join(', ')}]`);
    }
  }

  /**
   * Number of elements permuted (degree of S_n).
   */
  get size(): number {
    return this.mapping.length;
  }

  /**
   * Check if mapping is a valid bijection of {0, 1, ..., n-1}.
   */
  static isValid(mapping: readonly number[]): boolean {
    const n = mapping.length;
    const seen = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const v = mapping[i];
      if (!Number.isInteger(v) || v < 0 || v >= n || seen[v]) return false;
      seen[v] = 1;
    }
    return true;
  }

  /**
   * Act on an element x: returns σ(x).
   */
  act(x: number): number {
    return this.mapping[x];
  }

  /**
   * Computes the disjoint cycle decomposition of the permutation.
   * Cycles of length 1 (fixed points) are omitted by default unless includeFixed is true.
   */
  getDisjointCycles(labels?: string[], includeFixed = false): DisjointCycle[] {
    const visited = new Uint8Array(this.size);
    const cycles: DisjointCycle[] = [];

    for (let i = 0; i < this.size; i++) {
      if (visited[i]) continue;

      const currentCycle: number[] = [];
      let curr = i;
      while (!visited[curr]) {
        visited[curr] = 1;
        currentCycle.push(curr);
        curr = this.mapping[curr];
      }

      if (currentCycle.length > 1 || includeFixed) {
        cycles.push({
          elements: currentCycle.map((idx) => (labels ? labels[idx] : String(idx))),
          length: currentCycle.length,
        });
      }
    }

    return cycles;
  }

  /**
   * Inversion count of the permutation.
   */
  getInversionCount(): number {
    let count = 0;
    const n = this.size;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (this.mapping[i] > this.mapping[j]) count++;
      }
    }
    return count;
  }

  /**
   * Permutation Parity: 'even' (+1) or 'odd' (-1).
   */
  getParity(): 'even' | 'odd' {
    return this.getInversionCount() % 2 === 0 ? 'even' : 'odd';
  }

  static gcd(a: number, b: number): number {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const rem = x % y;
      x = y;
      y = rem;
    }
    return x;
  }

  static lcm(a: number, b: number): number {
    if (a === 0 || b === 0) return 0;
    return Math.abs((a * b) / Permutation.gcd(a, b));
  }
}
