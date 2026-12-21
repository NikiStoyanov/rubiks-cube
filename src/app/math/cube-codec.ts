import { FaceName, StandardMove } from '../types/cube';

/**
 * Standard move alphabet for 5-bit packing (0..26 < 32).
 */
export const CODEC_MOVES: readonly StandardMove[] = [
  'U',
  "U'",
  'U2',
  'D',
  "D'",
  'D2',
  'F',
  "F'",
  'F2',
  'B',
  "B'",
  'B2',
  'L',
  "L'",
  'L2',
  'R',
  "R'",
  'R2',
  'M',
  "M'",
  'M2',
  'E',
  "E'",
  'E2',
  'S',
  "S'",
  'S2',
];

const MOVE_TO_INDEX: ReadonlyMap<StandardMove, number> = new Map(CODEC_MOVES.map((m, i) => [m, i]));

export const CODEC_FACES: readonly FaceName[] = ['U', 'D', 'F', 'B', 'L', 'R'];
const FACE_TO_INDEX: ReadonlyMap<FaceName, number> = new Map(CODEC_FACES.map((f, i) => [f, i]));

const CIPHER_SECRET = 'AgyRubikCipherKey2026';

/**
 * Computes an 8-bit checksum for moves to detect tampering and act as cipher salt.
 */
function computeMovesChecksum(moves: readonly StandardMove[]): number {
  let h = 0x7a;
  for (let i = 0; i < moves.length; i++) {
    const s = moves[i];
    for (let j = 0; j < s.length; j++) {
      h = (h * 33 + s.charCodeAt(j) + (i + 1)) & 0xff;
    }
  }
  return h;
}

/**
 * Computes an 8-bit checksum for 54-facelet string.
 */
function computeFaceletsChecksum(faceletStr: string): number {
  let h = 0xc3;
  for (let i = 0; i < faceletStr.length; i++) {
    h = (h * 31 + faceletStr.charCodeAt(i) + (i + 1)) & 0xff;
  }
  return h;
}

/**
 * Fast symmetric stream cipher (RC4) for in-place obfuscation/encryption.
 */
function rc4Cipher(keyBytes: Uint8Array, data: Uint8Array): Uint8Array {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;

  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + keyBytes[i % keyBytes.length]) & 255;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }

  const out = new Uint8Array(data.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 255;
    j = (j + S[i]) & 255;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
    out[k] = data[k] ^ S[(S[i] + S[j]) & 255];
  }
  return out;
}

function getKeyBytes(secret: string, salt: number): Uint8Array {
  const str = `${secret}:${salt}`;
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i);
  }
  return out;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_MAP = new Uint8Array(256);
for (let idx = 0; idx < B64_CHARS.length; idx++) {
  B64_MAP[B64_CHARS.charCodeAt(idx)] = idx;
}

/**
 * URL-safe Base64 encoder (base64url without padding '=').
 * Pure implementation without Node Buffer or browser btoa dependencies.
 */
function toBase64Url(bytes: Uint8Array): string {
  let str = '';
  let i = 0;
  const len = bytes.length;
  while (i < len) {
    const b0 = bytes[i++];
    const b1 = i < len ? bytes[i++] : NaN;
    const b2 = i < len ? bytes[i++] : NaN;

    str += B64_CHARS[b0 >> 2];
    if (isNaN(b1)) {
      str += B64_CHARS[(b0 & 3) << 4];
    } else if (isNaN(b2)) {
      str += B64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
      str += B64_CHARS[(b1 & 15) << 2];
    } else {
      str += B64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
      str += B64_CHARS[((b1 & 15) << 2) | (b2 >> 6)];
      str += B64_CHARS[b2 & 63];
    }
  }
  return str;
}

/**
 * URL-safe Base64 decoder.
 * Pure implementation without Node Buffer or browser atob dependencies.
 */
function fromBase64Url(str: string): Uint8Array {
  const len = str.length;
  if (len === 0) return new Uint8Array(0);

  const byteLen = Math.floor((len * 3) / 4);
  const out = new Uint8Array(byteLen);

  let outIdx = 0;
  let i = 0;
  while (i < len) {
    const c0 = B64_MAP[str.charCodeAt(i++) & 0xff];
    const c1 = i < len ? B64_MAP[str.charCodeAt(i++) & 0xff] : 0;
    const c2 = i < len ? B64_MAP[str.charCodeAt(i++) & 0xff] : 0;
    const c3 = i < len ? B64_MAP[str.charCodeAt(i++) & 0xff] : 0;

    out[outIdx++] = (c0 << 2) | (c1 >> 4);
    if (outIdx < byteLen) {
      out[outIdx++] = ((c1 & 15) << 4) | (c2 >> 2);
    }
    if (outIdx < byteLen) {
      out[outIdx++] = ((c2 & 3) << 6) | c3;
    }
  }
  return out;
}

/**
 * Packs moves into 5 bits per move.
 */
function packMoves(moves: readonly StandardMove[]): Uint8Array {
  const bitLength = moves.length * 5;
  const byteLength = Math.ceil(bitLength / 8);
  const bytes = new Uint8Array(byteLength);

  let bitOffset = 0;
  for (const m of moves) {
    const id = MOVE_TO_INDEX.get(m) ?? 0;
    for (let b = 0; b < 5; b++) {
      const bit = (id >> (4 - b)) & 1;
      const byteIdx = Math.floor(bitOffset / 8);
      const bitInByte = 7 - (bitOffset % 8);
      bytes[byteIdx] |= bit << bitInByte;
      bitOffset++;
    }
  }
  return bytes;
}

/**
 * Unpacks 5-bit packed moves.
 */
function unpackMoves(bytes: Uint8Array, count: number): StandardMove[] {
  const moves: StandardMove[] = [];
  let bitOffset = 0;
  for (let m = 0; m < count; m++) {
    let id = 0;
    for (let b = 0; b < 5; b++) {
      const byteIdx = Math.floor(bitOffset / 8);
      const bitInByte = 7 - (bitOffset % 8);
      const bit = (bytes[byteIdx] >> bitInByte) & 1;
      id = (id << 1) | bit;
      bitOffset++;
    }
    if (id < CODEC_MOVES.length) {
      moves.push(CODEC_MOVES[id]);
    }
  }
  return moves;
}

/**
 * Packs 54 facelet letters into 3 bits each (54 * 3 = 162 bits = 21 bytes).
 */
function packFacelets(faceletStr: string): Uint8Array {
  const bytes = new Uint8Array(21);
  let bitOffset = 0;
  for (let i = 0; i < 54; i++) {
    const fn = (faceletStr[i] || 'U').toUpperCase() as FaceName;
    const val = FACE_TO_INDEX.get(fn) ?? 0;
    for (let b = 0; b < 3; b++) {
      const bit = (val >> (2 - b)) & 1;
      const byteIdx = Math.floor(bitOffset / 8);
      const bitInByte = 7 - (bitOffset % 8);
      bytes[byteIdx] |= bit << bitInByte;
      bitOffset++;
    }
  }
  return bytes;
}

/**
 * Unpacks 21 bytes into 54 facelet letters.
 */
function unpackFacelets(bytes: Uint8Array): string {
  let str = '';
  let bitOffset = 0;
  for (let i = 0; i < 54; i++) {
    let val = 0;
    for (let b = 0; b < 3; b++) {
      const byteIdx = Math.floor(bitOffset / 8);
      const bitInByte = 7 - (bitOffset % 8);
      const bit = (bytes[byteIdx] >> bitInByte) & 1;
      val = (val << 1) | bit;
      bitOffset++;
    }
    str += CODEC_FACES[val] ?? 'U';
  }
  return str;
}

export type DecodedCubeData =
  { type: 'moves'; moves: StandardMove[] } | { type: 'facelets'; facelets: string };

/**
 * Encrypts and encodes moves into a short, URL-safe token.
 */
export function encodeMovesToShortToken(moves: readonly StandardMove[]): string {
  const packed = packMoves(moves);
  const checksum = computeMovesChecksum(moves);
  const keyBytes = getKeyBytes(CIPHER_SECRET, checksum);
  const encrypted = rc4Cipher(keyBytes, packed);

  const count = moves.length;
  // Header:
  // byte 0: checksum / salt
  // byte 1: (type 0 in low 4 bits) | ((count >> 8) in high 4 bits)
  // byte 2: (count & 0xff)
  const packet = new Uint8Array(3 + encrypted.length);
  packet[0] = checksum;
  packet[1] = (0 & 0x0f) | (((count >> 8) & 0x0f) << 4);
  packet[2] = count & 0xff;
  packet.set(encrypted, 3);

  return toBase64Url(packet);
}

/**
 * Encrypts and encodes a 54-facelet string into a short, URL-safe token.
 */
export function encodeFaceletsToShortToken(faceletStr: string): string {
  const clean = faceletStr.toUpperCase().trim();
  const packed = packFacelets(clean);
  const checksum = computeFaceletsChecksum(clean);
  const keyBytes = getKeyBytes(CIPHER_SECRET, checksum);
  const encrypted = rc4Cipher(keyBytes, packed);

  // Header:
  // byte 0: checksum / salt
  // byte 1: type 1 (facelets)
  const packet = new Uint8Array(2 + encrypted.length);
  packet[0] = checksum;
  packet[1] = 1;
  packet.set(encrypted, 2);

  return toBase64Url(packet);
}

/**
 * Decodes and decrypts a short token into moves or 54-facelet string.
 * Returns null if token is invalid or tampered with.
 */
export function decodeShortToken(token: string): DecodedCubeData | null {
  if (!token || typeof token !== 'string') return null;
  try {
    const packet = fromBase64Url(token.trim());
    if (packet.length < 2) return null;

    const checksum = packet[0];
    const type = packet[1] & 0x0f;

    if (type === 0) {
      // Moves
      if (packet.length < 3) return null;
      const count = ((packet[1] >> 4) << 8) | packet[2];
      const encrypted = packet.subarray(3);

      const keyBytes = getKeyBytes(CIPHER_SECRET, checksum);
      const packed = rc4Cipher(keyBytes, encrypted);
      const moves = unpackMoves(packed, count);

      if (computeMovesChecksum(moves) !== checksum) {
        return null; // Tamper detected!
      }
      return { type: 'moves', moves };
    }

    if (type === 1) {
      // 54 facelets
      const encrypted = packet.subarray(2);
      const keyBytes = getKeyBytes(CIPHER_SECRET, checksum);
      const packed = rc4Cipher(keyBytes, encrypted);
      const facelets = unpackFacelets(packed);

      if (computeFaceletsChecksum(facelets) !== checksum) {
        return null; // Tamper detected!
      }
      return { type: 'facelets', facelets };
    }

    return null;
  } catch {
    return null;
  }
}
