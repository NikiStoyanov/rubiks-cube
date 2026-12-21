import { describe, it, expect } from 'vitest';
import {
  encodeMovesToShortToken,
  encodeFaceletsToShortToken,
  decodeShortToken,
  CODEC_MOVES,
} from './cube-codec';
import { StandardMove } from '../types/cube';

describe('Cube Codec & Move Encryption Suite', () => {
  it('encrypts and decrypts a standard 4-move algorithm with a very short token', () => {
    const moves: StandardMove[] = ['R', 'U', "R'", "U'"];
    const token = encodeMovesToShortToken(moves);

    // Verify token is very short (< 12 characters)
    expect(token.length).toBeLessThanOrEqual(12);
    // Verify token is URL-safe
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = decodeShortToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.type).toBe('moves');
    if (decoded?.type === 'moves') {
      expect(decoded.moves).toEqual(moves);
    }
  });

  it('encrypts and decrypts a full 20-move scramble into an ultra-short token (< 25 chars)', () => {
    const scramble: StandardMove[] = [
      'R',
      'U',
      "R'",
      "U'",
      'F2',
      'D',
      "B'",
      'L2',
      'U',
      'R',
      'D2',
      'F',
      "L'",
      'B',
      'R2',
      "U'",
      'D',
      "F'",
      'L',
      'U2',
    ];
    const token = encodeMovesToShortToken(scramble);

    // Old plain text length was ~60 characters: `R_U_R'_U'_F2_D_B'_L2_U_R_D2_F_L'_B_R2_U'_D_F'_L_U2`
    // New encrypted token should be under 25 characters!
    expect(token.length).toBeLessThan(25);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = decodeShortToken(token);
    expect(decoded).not.toBeNull();
    if (decoded?.type === 'moves') {
      expect(decoded.moves).toEqual(scramble);
    }
  });

  it('correctly handles all 27 standard and slice moves', () => {
    const allMoves = [...CODEC_MOVES];
    const token = encodeMovesToShortToken(allMoves);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = decodeShortToken(token);
    expect(decoded).not.toBeNull();
    if (decoded?.type === 'moves') {
      expect(decoded.moves).toEqual(allMoves);
    }
  });

  it('produces deterministic tokens for identical move inputs', () => {
    const moves: StandardMove[] = ['F', 'R', 'U', "R'", "U'", "F'"];
    const token1 = encodeMovesToShortToken(moves);
    const token2 = encodeMovesToShortToken(moves);
    expect(token1).toBe(token2);
  });

  it('safely rejects tampered or corrupted tokens', () => {
    const moves: StandardMove[] = ['R', 'U', "R'", "U'"];
    const token = encodeMovesToShortToken(moves);

    // Tamper with the middle character
    const tampered = token.slice(0, 3) + (token[3] === 'A' ? 'B' : 'A') + token.slice(4);
    const decoded = decodeShortToken(tampered);
    expect(decoded).toBeNull();
  });

  it('encrypts and decrypts 54-facelet custom cube representations', () => {
    const facelets = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
    const token = encodeFaceletsToShortToken(facelets);

    // 54 raw letters packed and encrypted to ~31 characters
    expect(token.length).toBeLessThanOrEqual(32);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = decodeShortToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.type).toBe('facelets');
    if (decoded?.type === 'facelets') {
      expect(decoded.facelets).toBe(facelets);
    }
  });

  it('handles empty moves gracefully', () => {
    const token = encodeMovesToShortToken([]);
    const decoded = decodeShortToken(token);
    expect(decoded).not.toBeNull();
    if (decoded?.type === 'moves') {
      expect(decoded.moves).toEqual([]);
    }
  });

  it('returns null on invalid token strings', () => {
    expect(decodeShortToken('')).toBeNull();
    expect(decodeShortToken('invalid')).toBeNull();
    expect(decodeShortToken('!!!')).toBeNull();
  });
});
