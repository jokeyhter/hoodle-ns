/**
 * HOODLE (Hoodle NS) — core on-chain-mirrored domain model.
 *
 * These shapes mirror the registry Record struct and AgentCard manifest defined
 * in the protocol spec (cd.md §3.1 / §3.2). The API persists a local mirror
 * of this state so the explorer, resolver and live simulation stay coherent
 * across restarts.
 */

export type Tld = '.agent';

export type AgentCategory =
  | 'base'
  | 'defi'
  | 'rwa'
  | 'security'
  | 'social'
  | 'trading'
  | 'oracle'
  | 'infra'
  | 'research'
  | 'gaming'
  | 'nft'
  | 'dao'
  | 'data';

export type PriceTier = 'premium' | 'standard' | 'accessible';

/** AgentCard NFT manifest — stored on Arweave in production (cd.md §3.2). */
export interface AgentCard {
  name: string;
  symbol: 'HOODLE';
  version: string;
  description: string;
  avatarSeed: string; // deterministic seed for the generative AgentCard avatar
  capabilities: string[];
  chains: string[];
  endpoints: {
    webhook: string;
    websocket: string;
  };
  payment: {
    accepted: string[];
    perTaskUsdg: number;
  };
  /** EAS attestation UID (bytes32) linking the manifest to ERC-8004 identity. */
  identityAttestation: string;
  reputationScore: number; // 0 - 10000
  verified: boolean;
  soulbound: boolean; // ERC-5192 locked AgentCard
  cardTokenId: string; // AgentCard ERC-721 tokenId (decimal string)
}

/** Mirror of the on-chain registry Record struct (cd.md §3.1). */
export interface NameRecord {
  /** Fully-qualified name, e.g. "executor.defi.agent". */
  name: string;
  label: string; // left-most label, e.g. "executor"
  category: AgentCategory;
  tld: Tld;
  /** ENS-compatible namehash node (bytes32 hex) — the registry key. */
  node: string;
  /** uint256(node) — the ERC-721 tokenId of the name (decimal string). */
  tokenId: string;
  owner: string; // authority address (0x…)
  resolver: string; // wallet/contract the name resolves to
  metadataUri: string; // ar:// URI to the AgentCard JSON
  expiryTimestamp: number; // unix seconds, 0 = permanent
  verified: boolean;
  linkedWallets: string[];
  tier: PriceTier;
  priceEth: number;
  card: AgentCard;
  createdAt: number; // unix ms
  updatedAt: number; // unix ms
  /** Rolling task counter — drives the "live network" feel. */
  tasksServed: number;
  /** True for real names read from the on-chain registry (vs the simulation). */
  onchain?: boolean;
}

export type ActivityType =
  | 'register'
  | 'mint_card'
  | 'verify'
  | 'renew'
  | 'transfer'
  | 'link_wallet'
  | 'update_metadata'
  | 'update_resolver'
  | 'category_create'
  | 'resolve'
  | 'task';

/** A single event in the live activity stream. */
export interface ActivityEvent {
  id: string;
  type: ActivityType;
  name: string;
  category: AgentCategory;
  actor: string; // address of the actor (owner / counterparty)
  counterparty?: string; // for transfers
  amountEth?: number;
  timestamp: number; // unix ms
}

/** Aggregate protocol metrics surfaced on the Stats page. */
export interface ProtocolStats {
  totalNames: number;
  verifiedAgents: number;
  categories: number;
  volumeEth: number; // cumulative registration + renewal volume
  buybackBurnEth: number; // 25% buyback & burn (cd.md §4.2)
  treasuryEth: number; // 40% treasury
  stakersEth: number; // 30% to $HOODLE stakers
  tasksServed: number;
  registrationsByTier: Record<PriceTier, number>;
  registrationsByCategory: Record<string, number>;
}

/** The full persisted database shape. */
export interface DbSchema {
  meta: {
    genesis: number; // unix ms of first boot
    lastTick: number; // unix ms of last simulation tick
    seeded: boolean;
    version: number;
  };
  names: NameRecord[];
  activity: ActivityEvent[];
  pricing: {
    volumeEth: number; // cumulative gross fees collected
    buybackBurnEth: number;
    treasuryEth: number;
    stakersEth: number;
  };
}
