import { createHash, randomBytes } from 'node:crypto';

/**
 * HOODLE · Hoodle NS — EVM primitives, dependency-free.
 *
 * Implements keccak-256 (the Ethereum variant of Keccak, 0x01 padding) and the
 * ENS-compatible namehash from the spec (cd.md §3.1):
 *
 *   node = keccak256(abi.encodePacked(parentNode, keccak256(bytes(label))))
 *   tokenId = uint256(node)
 */

// ───────────────────────────── keccak-256 ──────────────────────────────

const RC: bigint[] = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an,
  0x8000000080008000n, 0x000000000000808bn, 0x0000000080000001n,
  0x8000000080008081n, 0x8000000000008009n, 0x000000000000008an,
  0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n,
  0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n,
  0x000000000000800an, 0x800000008000000an, 0x8000000080008081n,
  0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];

/** Rho rotation offsets, indexed by lane = x + 5y. */
const RHO: number[] = [
  0, 1, 62, 28, 27,
  36, 44, 6, 55, 20,
  3, 10, 43, 25, 39,
  41, 45, 15, 21, 8,
  18, 2, 61, 56, 14,
];

const MASK64 = (1n << 64n) - 1n;

function rotl64(v: bigint, n: number): bigint {
  const b = BigInt(n);
  return ((v << b) | (v >> (64n - b))) & MASK64;
}

function keccakF(state: bigint[]): void {
  for (let round = 0; round < 24; round++) {
    // θ
    const c = new Array<bigint>(5);
    for (let x = 0; x < 5; x++) {
      c[x] = state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20];
    }
    for (let x = 0; x < 5; x++) {
      const d = c[(x + 4) % 5] ^ rotl64(c[(x + 1) % 5], 1);
      for (let y = 0; y < 5; y++) state[x + 5 * y] ^= d;
    }
    // ρ + π
    const b = new Array<bigint>(25);
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        b[y + 5 * ((2 * x + 3 * y) % 5)] = rotl64(state[x + 5 * y], RHO[x + 5 * y]);
      }
    }
    // χ
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        state[x + 5 * y] =
          b[x + 5 * y] ^ (~b[((x + 1) % 5) + 5 * y] & MASK64 & b[((x + 2) % 5) + 5 * y]);
      }
    }
    // ι
    state[0] ^= RC[round];
  }
}

/** keccak256 over raw bytes → 32-byte Buffer (Ethereum padding 0x01…0x80). */
export function keccak256(input: Uint8Array | string): Buffer {
  const data =
    typeof input === 'string' ? Buffer.from(input, 'utf8') : Buffer.from(input);
  const rate = 136; // 1088-bit rate for 256-bit output
  const padded = Buffer.alloc(Math.ceil((data.length + 1) / rate) * rate);
  data.copy(padded);
  padded[data.length] |= 0x01;
  padded[padded.length - 1] |= 0x80;

  const state = new Array<bigint>(25).fill(0n);
  for (let off = 0; off < padded.length; off += rate) {
    for (let i = 0; i < rate / 8; i++) {
      state[i] ^= padded.readBigUInt64LE(off + i * 8);
    }
    keccakF(state);
  }

  const out = Buffer.alloc(32);
  for (let i = 0; i < 4; i++) out.writeBigUInt64LE(state[i], i * 8);
  return out;
}

export function keccak256Hex(input: Uint8Array | string): string {
  return `0x${keccak256(input).toString('hex')}`;
}

// ───────────────────────────── namehash ────────────────────────────────

/**
 * ENS-compatible namehash (EIP-137): fold labels right-to-left starting from
 * the zero node. "scout.agent" → keccak(keccak(0x00×32 ++ keccak("agent")) ++ keccak("scout")).
 */
export function namehash(name: string): string {
  let node: Buffer = Buffer.alloc(32);
  const clean = name.trim().toLowerCase().replace(/\.$/, '');
  if (clean.length) {
    const labels = clean.split('.');
    for (let i = labels.length - 1; i >= 0; i--) {
      node = keccak256(Buffer.concat([node, keccak256(labels[i])]));
    }
  }
  return `0x${node.toString('hex')}`;
}

/** ERC-721 tokenId for a name: uint256(namehash) as a decimal string. */
export function tokenIdFor(name: string): string {
  return BigInt(namehash(name)).toString(10);
}

// ───────────────────────────── addresses ───────────────────────────────

/** EIP-55 checksum casing for a 20-byte hex address. */
export function toChecksumAddress(addr: string): string {
  const hex = addr.toLowerCase().replace(/^0x/, '');
  const hash = keccak256(hex).toString('hex');
  let out = '0x';
  for (let i = 0; i < hex.length; i++) {
    out += parseInt(hash[i], 16) >= 8 ? hex[i].toUpperCase() : hex[i];
  }
  return out;
}

/** A believable, freshly-random EVM address (20 bytes, EIP-55 checksummed). */
export function randomAddress(): string {
  return toChecksumAddress(`0x${randomBytes(20).toString('hex')}`);
}

/** Deterministic address from a seed string — a given bot keeps its wallet. */
export function addressFromSeed(seed: string): string {
  const hash = createHash('sha256').update(`hoodle:wallet:${seed}`).digest();
  return toChecksumAddress(`0x${hash.subarray(0, 20).toString('hex')}`);
}

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

/** A believable EAS attestation UID (bytes32) for the AgentCard manifest. */
export function attestationUid(name: string): string {
  return keccak256Hex(`hoodle:eas:${name}`);
}

/** A believable Arweave metadata URI for the AgentCard manifest. */
export function metadataUri(name: string): string {
  const txid = createHash('sha256')
    .update(`ar:${name}`)
    .digest('base64url')
    .slice(0, 43);
  return `ar://${txid}`;
}

/** Shorten an address for UI display: 0xAbCd…WxYz */
export function shortAddress(addr: string, head = 6, tail = 4): string {
  if (addr.length <= head + tail + 1) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}
