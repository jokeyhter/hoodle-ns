import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';
import {
  attestationUid,
  keccak256Hex,
  namehash,
  sha256Hex,
  toChecksumAddress,
  tokenIdFor,
} from '../domain/evm';
import { priceForLabel } from '../domain/pricing';
import { StoreService } from '../store/store.service';
import type { AgentCategory, NameRecord } from '../domain/types';

/**
 * Reads the REAL names registered in the HoodleRegistry contract by scanning
 * `NameRegistered` logs over JSON-RPC (eth_getLogs), decodes them and exposes
 * them so the registry/explore endpoints surface actual on-chain
 * registrations — not just the simulation.
 *
 * Disabled until the contract address + RPC are configured:
 *   HOODLE_REGISTRY=0x…   ROBINHOOD_RPC=https://…
 */
const REGISTRY = process.env.HOODLE_REGISTRY || '';
const RPC = process.env.ROBINHOOD_RPC || '';

// event NameRegistered(bytes32 indexed node, address indexed owner, string name, uint256 expiry)
const TOPIC_NAME_REGISTERED = keccak256Hex(
  'NameRegistered(bytes32,address,string,uint256)',
);

const VALID = new Set<string>([
  'defi', 'rwa', 'security', 'social', 'trading', 'oracle',
  'infra', 'research', 'gaming', 'nft', 'dao', 'data',
]);

interface EthLog {
  topics: string[];
  data: string;
  blockNumber: string;
}

@Injectable()
export class OnchainIndexerService implements OnModuleInit {
  private readonly logger = new Logger(OnchainIndexerService.name);
  private records: NameRecord[] = [];
  private seen = new Set<string>();
  private firstLoadDone = false;

  constructor(private readonly store: StoreService) {}

  async onModuleInit(): Promise<void> {
    if (!this.enabled) {
      this.logger.log(
        'On-chain indexer idle — set HOODLE_REGISTRY + ROBINHOOD_RPC to index real registrations.',
      );
      return;
    }
    await this.refresh().catch((e) =>
      this.logger.warn(`initial index failed: ${e?.message ?? e}`),
    );
  }

  private get enabled(): boolean {
    return /^0x[0-9a-fA-F]{40}$/.test(REGISTRY) && RPC.startsWith('http');
  }

  getNames(): NameRecord[] {
    return this.records;
  }

  @Interval('hoodle-indexer', 25_000)
  async tick(): Promise<void> {
    if (!this.enabled) return;
    await this.refresh().catch(() => {});
  }

  async refresh(): Promise<number> {
    if (!this.enabled) return 0;
    const res = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getLogs',
        params: [
          {
            address: REGISTRY,
            fromBlock: '0x0',
            toBlock: 'latest',
            topics: [TOPIC_NAME_REGISTERED],
          },
        ],
      }),
    });
    const json = (await res.json()) as { result?: EthLog[] };
    const logs = json?.result;
    if (!Array.isArray(logs)) return this.records.length;

    const out: NameRecord[] = [];
    const fresh: NameRecord[] = [];
    for (const log of logs) {
      const rec = this.decode(log);
      if (!rec) continue;
      out.push(rec);
      if (!this.seen.has(rec.name)) {
        this.seen.add(rec.name);
        fresh.push(rec);
      }
    }
    out.sort((x, y) => y.createdAt - x.createdAt);
    this.records = out;

    // Surface freshly-registered names in the live activity feed (only recent,
    // and never on the very first load so a restart doesn't replay history).
    if (this.firstLoadDone && fresh.length) {
      const now = Date.now();
      this.store.mutate((db) => {
        for (const r of fresh) {
          if (now - r.createdAt < 20 * 60 * 1000) {
            db.activity.push({
              id: randomUUID(),
              type: 'register',
              name: r.name,
              category: r.category,
              actor: r.owner,
              amountEth: r.priceEth,
              timestamp: now,
            });
          }
        }
      });
    }
    this.firstLoadDone = true;
    if (fresh.length)
      this.logger.log(`indexed ${out.length} on-chain names (+${fresh.length} new)`);
    return out.length;
  }

  /**
   * Decode a NameRegistered log:
   *   topics[1] = node (bytes32) · topics[2] = owner (address, left-padded)
   *   data      = abi.encode(string name, uint256 expiry)
   */
  private decode(log: EthLog): NameRecord | null {
    if (log.topics?.length !== 3 || !log.data) return null;
    const owner = toChecksumAddress(`0x${log.topics[2].slice(-40)}`);
    const data = Buffer.from(log.data.replace(/^0x/, ''), 'hex');
    if (data.length < 128) return null;

    const strOffset = Number(BigInt(`0x${data.subarray(0, 32).toString('hex')}`));
    const expiry = Number(BigInt(`0x${data.subarray(32, 64).toString('hex')}`));
    const strLen = Number(
      BigInt(`0x${data.subarray(strOffset, strOffset + 32).toString('hex')}`),
    );
    if (strLen === 0 || strLen > 128 || strOffset + 32 + strLen > data.length)
      return null;
    const name = data
      .subarray(strOffset + 32, strOffset + 32 + strLen)
      .toString('utf8');
    if (!name.endsWith('.agent')) return null;

    const bare = name.replace(/\.agent$/, '');
    const parts = bare.split('.');
    const label = parts[0];
    const category = (parts[1] && VALID.has(parts[1]) ? parts[1] : 'base') as AgentCategory;
    const { tier, priceEth } = priceForLabel(label);
    const YEAR = 31_536_000;
    const createdAt = expiry > 0 ? (expiry - YEAR) * 1000 : Date.now();

    return {
      name,
      label,
      category,
      tld: '.agent',
      node: namehash(name),
      tokenId: tokenIdFor(name),
      owner,
      resolver: owner,
      metadataUri: '',
      expiryTimestamp: expiry,
      verified: true,
      linkedWallets: [],
      tier,
      priceEth,
      card: {
        name,
        symbol: 'HOODLE',
        version: '1.0',
        description: 'Registered on-chain via Hoodle NS on Robinhood Chain.',
        avatarSeed: sha256Hex(name).slice(0, 16),
        capabilities: [],
        chains: ['robinhood'],
        endpoints: { webhook: '', websocket: '' },
        payment: { accepted: ['ETH'], perTaskUsdg: 0 },
        identityAttestation: attestationUid(name),
        reputationScore: 0,
        verified: true,
        soulbound: false,
        cardTokenId: tokenIdFor(`card.${name}`),
      },
      createdAt,
      updatedAt: createdAt,
      tasksServed: 0,
      onchain: true,
    };
  }
}
