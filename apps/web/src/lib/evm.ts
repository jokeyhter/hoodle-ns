// Client helpers to talk to the HoodleRegistry contract (onchain/src/HoodleRegistry.sol).
// Names are ERC-721 tokens: tokenId = uint256(namehash(fqn)) — cd.md §3.1.
import { namehash as viemNamehash, parseEther, type Address } from 'viem';

/**
 * Registry / token deployment addresses. Until the contracts are deployed to
 * Robinhood Chain these stay unset and the app falls back to the demo API
 * registry, so the full flow keeps working end-to-end.
 */
export const REGISTRY_ADDRESS = (process.env.NEXT_PUBLIC_HOODLE_REGISTRY ||
  '') as Address | '';
export const HOODLE_TOKEN_ADDRESS = (process.env.NEXT_PUBLIC_HOODLE_TOKEN ||
  '') as Address | '';

/** HoodlePaymaster — pay registration in $HOODLE at −25% (first update). */
export const PAYMASTER_ADDRESS = (process.env.NEXT_PUBLIC_HOODLE_PAYMASTER ||
  '') as Address | '';

/** Demo protocol treasury (replace via NEXT_PUBLIC_TREASURY for production). */
export const TREASURY = (process.env.NEXT_PUBLIC_TREASURY ||
  '0x5d452BF8f830cE0dd1236A7cF7eEccbD11f8FBDC') as Address;

export const hasRegistry = /^0x[0-9a-fA-F]{40}$/.test(REGISTRY_ADDRESS);
export const hasToken = /^0x[0-9a-fA-F]{40}$/.test(HOODLE_TOKEN_ADDRESS);
export const hasPaymaster = /^0x[0-9a-fA-F]{40}$/.test(PAYMASTER_ADDRESS);

/** $HOODLE token discount for paying registration in-token (cd.md §5). */
export const TOKEN_DISCOUNT_PCT = 25;

/** ENS-compatible namehash → bytes32 node (cd.md §3.1). */
export function node(fqn: string): `0x${string}` {
  return viemNamehash(fqn);
}

/** ERC-721 tokenId = uint256(namehash). */
export function tokenIdOf(fqn: string): bigint {
  return BigInt(viemNamehash(fqn));
}

/** Tiered ETH pricing by left-most label length (cd.md §5). */
export function priceEthFor(label: string): number {
  if (label.length <= 4) return 0.2;
  if (label.length <= 9) return 0.04;
  return 0.004;
}

export function priceWeiFor(label: string): bigint {
  return parseEther(String(priceEthFor(label)));
}

/** ABI subset of HoodleRegistry used by the web app. */
export const REGISTRY_ABI = [
  {
    type: 'function',
    name: 'register',
    stateMutability: 'payable',
    inputs: [
      { name: 'fqn', type: 'string' },
      { name: 'resolver_', type: 'address' },
      { name: 'metadataURI_', type: 'string' },
    ],
    outputs: [{ name: 'node', type: 'bytes32' }],
  },
  {
    type: 'function',
    name: 'available',
    stateMutability: 'view',
    inputs: [{ name: 'fqn', type: 'string' }],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'resolve',
    stateMutability: 'view',
    inputs: [{ name: 'fqn', type: 'string' }],
    outputs: [
      { name: 'node', type: 'bytes32' },
      { name: 'owner', type: 'address' },
      { name: 'resolver', type: 'address' },
      { name: 'metadataURI', type: 'string' },
      { name: 'expiry', type: 'uint64' },
      { name: 'verified', type: 'bool' },
    ],
  },
] as const;

/** ABI subset of the $HOODLE ERC-20. */
export const ERC20_ABI = [
  {
    type: 'function',
    name: 'transfer',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'value', type: 'uint256' },
    ],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'approve',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'value', type: 'uint256' },
    ],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'allowance',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ type: 'uint256' }],
  },
] as const;

/** ABI subset of HoodlePaymaster (register paying in $HOODLE, −25%). */
export const PAYMASTER_ABI = [
  {
    type: 'function',
    name: 'quote',
    stateMutability: 'view',
    inputs: [{ name: 'fqn', type: 'string' }],
    outputs: [
      { name: 'ethPrice', type: 'uint256' },
      { name: 'tokenAmount', type: 'uint256' },
    ],
  },
  {
    type: 'function',
    name: 'registerWithToken',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'fqn', type: 'string' },
      { name: 'resolver_', type: 'address' },
      { name: 'uri', type: 'string' },
    ],
    outputs: [{ name: 'node', type: 'bytes32' }],
  },
] as const;

/** Block-explorer tx link for the connected chain (Arbiscan by default). */
export function explorerTx(hash: string, explorerBase?: string): string {
  const base = explorerBase || 'https://arbiscan.io';
  return `${base.replace(/\/$/, '')}/tx/${hash}`;
}

export function explorerAddress(addr: string, explorerBase?: string): string {
  const base = explorerBase || 'https://arbiscan.io';
  return `${base.replace(/\/$/, '')}/address/${addr}`;
}
