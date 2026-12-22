import { describe, expect, it } from 'vitest';
import { Permutation } from './permutation';

describe('Permutation (Group Theory S_n)', () => {
  it('validates bijective mappings and rejects invalid mappings', () => {
    expect(Permutation.isValid([2, 0, 1])).toBe(true);
    expect(Permutation.isValid([0, 1, 1, 3])).toBe(false);
    expect(Permutation.isValid([0, 1, 5, 2])).toBe(false);
    expect(Permutation.isValid([-1, 0, 1])).toBe(false);
    expect(Permutation.isValid([0, 1.5, 2])).toBe(false);

    expect(() => new Permutation([0, 1, 1, 3])).toThrow();
    expect(() => new Permutation([0, 1, 5, 2])).toThrow();
  });

  it('exposes size, mapping, and act(i)', () => {
    const p = new Permutation([2, 0, 1]);
    expect(p.size).toBe(3);
    expect(p.mapping).toEqual([2, 0, 1]);
    expect(p.act(0)).toBe(2);
    expect(p.act(1)).toBe(0);
    expect(p.act(2)).toBe(1);
  });

  it('computes disjoint cycle decomposition with optional custom labels', () => {
    const p = new Permutation([2, 3, 4, 1, 0]);
    const numericCycles = p.getDisjointCycles();
    expect(numericCycles.length).toBe(2);
    expect(numericCycles.some((c) => c.length === 3)).toBe(true);
    expect(numericCycles.some((c) => c.length === 2)).toBe(true);

    const labeledCycles = p.getDisjointCycles(['A', 'B', 'C', 'D', 'E']);
    expect(labeledCycles[0].elements).toEqual(['A', 'C', 'E']);
    expect(labeledCycles[1].elements).toEqual(['B', 'D']);

    const id = new Permutation([0, 1, 2, 3]);
    expect(id.getDisjointCycles()).toEqual([]);
    expect(id.getDisjointCycles(undefined, true).length).toBe(4);
  });

  it('computes inversion count and permutation parity (even/odd)', () => {
    const id = new Permutation([0, 1, 2, 3]);
    expect(id.getInversionCount()).toBe(0);
    expect(id.getParity()).toBe('even');

    const transposition = new Permutation([1, 0, 2, 3]);
    expect(transposition.getInversionCount()).toBe(1);
    expect(transposition.getParity()).toBe('odd');

    const cycle3 = new Permutation([1, 2, 0, 3]);
    expect(cycle3.getInversionCount()).toBe(2);
    expect(cycle3.getParity()).toBe('even');
  });

  it('computes gcd and lcm accurately including zero/negative edge cases', () => {
    expect(Permutation.gcd(12, 18)).toBe(6);
    expect(Permutation.gcd(-12, 18)).toBe(6);
    expect(Permutation.gcd(7, 0)).toBe(7);
    expect(Permutation.lcm(4, 6)).toBe(12);
    expect(Permutation.lcm(0, 5)).toBe(0);
    expect(Permutation.lcm(3, 5)).toBe(15);
  });
});
