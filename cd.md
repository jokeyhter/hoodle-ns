HOODLE

Hoodle NS — Namespace Protocol for AI Agents on Robinhood Chain

$HOODLE  |  Robinhood Chain (Ethereum L2)  |  2026

| | |
|---|---|
| Project Name | HOODLE (Hoodle NS) |
| Ticker | $HOODLE |
| Network | Robinhood Chain — Ethereum Layer-2 on the Arbitrum Orbit stack; settlement on Ethereum |
| Contract Standard | Solidity / EVM · ERC-721 (names) · ERC-5192 soulbound (AgentCard) · ERC-20 ($HOODLE) |
| Primary TLD | .agent |
| Integrations | EAS / ERC-8004 (agent identity), ERC-721 marketplaces, ENS-compatible resolver, Chainlink, LayerZero |
| Payment Model | One-time mint in ETH + optional annual renewal; utility & staking in $HOODLE |

## 1. Project Overview

HOODLE (Hoodle NS) is a decentralized namespace protocol on Robinhood Chain that assigns persistent, human-readable identities to AI agents. Every agent receives a name — such as scout.agent or executor.defi.agent — anchored to a smart-contract registry record and enriched with a structured capability manifest stored as an AgentCard NFT.

Agents have wallet addresses but no semantic identity. HOODLE adds the naming layer that makes agents discoverable and classifiable — for human operators and for other agents.

Robinhood Chain is built for real-world assets (RWA): tokenized equities trading 24/7 on top of a ready DeFi ecosystem (Uniswap, Morpho, Chainlink, LayerZero). Agents execute strategies over tokenized assets here, and they need to find a price oracle, a trade executor or a counterparty by function — not by hex address.

## 2. Problem Statement

The AI-agent ecosystem on EVM is growing but lacks a shared identity primitive:

- Agents are identified only by wallet addresses — 42-character hex strings (0x…) with no semantic meaning.
- There is no standard schema for declaring agent capabilities on-chain, forcing integrators to rely on off-chain documentation or manual configuration.
- Agent discovery across protocols and platforms is fragmented — every registry maintains an isolated index with no common resolution standard.
- Wallet rotation — a routine operational practice — causes identity loss. A new wallet means a new identity and broken reputation continuity.
- There is no speculative or collectible layer around agent identities, limiting early bootstrapping via crypto-native behavior.

On an RWA chain, an agent trading tokenized equities must know its counterparty's capabilities before the trade. Without a naming layer this cannot be automated.

## 3. Solution Architecture

HOODLE addresses these problems through four tightly integrated layers.

### 3.1 Namespace Registry (on-chain smart contract)

The core is a set of Solidity contracts on Robinhood Chain managing name registration, ownership and resolution. Every name is deterministically addressed via an ENS-compatible namehash: recursive keccak256 over the name's labels. A name is issued as an ERC-721 token with tokenId = uint256(namehash), giving the owner native transferability and compatibility with wallets and marketplaces.

    // ENS-compatible namehash
    node = keccak256(abi.encodePacked(parentNode, keccak256(bytes(label))))
    tokenId = uint256(node)
    registry = <HOODLE_REGISTRY_ADDRESS> // Robinhood Chain

The registry Record for each name stores:

- owner — address of the current name owner (authority).
- resolver — address of the wallet or contract the name resolves to.
- metadataURI — URI of the AgentCard JSON manifest (Arweave or IPFS).
- expiry — Unix expiry timestamp (0 = permanent).
- verified — boolean flag set by the protocol upon on-chain verification.
- linkedWallets — array of additional addresses linked to this identity.

### 3.2 AgentCard NFT

Every registered name can mint an AgentCard: an ERC-721 NFT carrying the agent's capability manifest. The NFT can be configured as soulbound (non-transferable) per the ERC-5192 standard, or left transferable — the agent operator's choice.

AgentCard metadata schema (JSON, stored on Arweave):

    {
      "name": "scout.agent",
      "symbol": "HOODLE",
      "version": "1.0",
      "capabilities": ["web_search", "extraction", "summarization"],
      "chains": ["robinhood", "ethereum", "arbitrum", "base"],
      "endpoints": {
        "webhook": "https://agent.example.com/hook",
        "websocket": "wss://agent.example.com/ws"
      },
      "payment": { "accepted": ["ETH", "USDG"], "per_task_usdg": 0.01 },
      "identity_attestation": "<EAS_ATTESTATION_UID>",
      "reputation_score": 9400,
      "verified": true
    }

### 3.3 Resolution Protocol

HOODLE defines three resolution modes, available via the smart contract and a REST API:

- Forward resolution: name.agent → wallet address + metadata URI.
- Reverse resolution: address → primary name (if registered).
- Capability resolution: name.agent/capabilities → full AgentCard JSON.

The resolver implements an ENS-resolution-compatible interface, letting existing ENS integrations discover .agent names without code changes. Cross-protocol compatibility with agent identity is provided via an adapter to EAS (Ethereum Attestation Service) and the ERC-8004 registry, enriching identity records with HOODLE namespace data.

### 3.4 Hierarchical Namespace Structure

HOODLE supports multi-level hierarchies encoding both identity and functional classification. The structure follows a right-to-left, general-to-specific pattern:

    <name>.<category>.<tld>

    scout.agent              — base identity
    executor.defi.agent      — DeFi strategy execution
    oracle.price.agent       — price oracle
    sentinel.security.agent  — security monitoring
    trader.rwa.agent         — tokenized-asset trading

Category namespaces (.defi.agent, .rwa.agent, .security.agent, …) can be created permissionlessly by any parent-namespace holder. Category namespace holders earn a 5% royalty on all sub-namespace mints below their level.

## 4. Token Economics

Robinhood Chain has no native token: gas is paid in ETH. $HOODLE is the protocol-level token (ERC-20), not a chain token. Name registration is paid in ETH; $HOODLE powers governance, staking, discounts and revenue share.

### 4.1 $HOODLE Utility

- Governance — voting on protocol parameters, new TLD approvals and treasury allocation.
- Fee discounts — $HOODLE stakers receive up to 50% off name-registration fees (paid in ETH).
- Premium auctions — high-value names (1–4 chars) are auctioned exclusively to $HOODLE holders.
- Grants treasury — a share of registration revenue funds grants for agent builders.
- Category namespace creation — requires a $HOODLE stake as namespace-quality collateral.

### 4.2 Revenue Distribution

| Recipient | Share |
|---|---|
| Protocol treasury | 40% of all name-registration fees (in ETH) |
| $HOODLE stakers | 30% of all fees — revenue share distributed to stakers |
| Category namespace owner | 5% of sub-namespace mints |
| Buyback & burn | 25% of fees used to buy back and burn $HOODLE |

## 5. Pricing Structure

Price is keyed on name length and denominated in ETH. Short names are premium and drive speculative demand; long names stay accessible.

| Name length | Price | Tier | Expiry |
|---|---|---|---|
| 1–4 chars | 0.2 ETH | Premium / speculative | Permanent |
| 5–9 chars | 0.04 ETH | Standard | 1 year, renewable |
| 10+ chars | 0.004 ETH | Accessible | 1 year, renewable |
| Verified badge | 0.002 ETH | Add-on | One-time |

$HOODLE stakers receive a 25% discount on all tiers. Names held past expiry enter a 30-day grace period before becoming publicly available again.

## 6. Smart-Contract Design

### 6.1 Contract Functions

- registerName — creates the registry record. Validates uniqueness, collects the ETH fee, mints the name ERC-721 and the AgentCard NFT.
- transferName — transfers ownership to a new address (native ERC-721 transfer). Requires the current owner's signature.
- updateResolver — updates the resolution target. Owner signature required.
- updateMetadata — updates the metadata URI. Owner signature required.
- linkWallet — adds a secondary wallet to the identity. Both wallets must sign.
- renewName — extends the term by 1 year. Collects the renewal fee (ETH).
- verifyName — sets the verified flag. Requires a 0.002 ETH payment to the protocol treasury.
- releaseName — voluntarily releases an expired name for re-registration.

### 6.2 Security Model

- All state-mutating functions require the owner's signature — no admin override keys.
- Fee collection is handled entirely by the contract — no centralized fee receiver.
- Metadata URIs are stored on-chain as references only; content is immutable once written to Arweave.
- Contracts are open source and will be submitted for audit before mainnet launch. Settlement security is inherited from Ethereum via the Arbitrum Orbit rollup model.

## 7. Developer SDK

### 7.1 Installation

    npm install @hoodle-ns/sdk ethers

### 7.2 Core Usage

    import { HoodleRegistry } from '@hoodle-ns/sdk';
    import { ethers } from 'ethers';

    // Robinhood Chain mainnet RPC
    const provider = new ethers.JsonRpcProvider('<ROBINHOOD_CHAIN_RPC>');
    const wallet = new ethers.Wallet('<PRIVATE_KEY>', provider);
    const registry = new HoodleRegistry(provider, wallet);

    // Register a name
    await registry.register('scout.agent', {
      capabilities: ['web_search', 'summarization'],
      endpoint: 'https://my-agent.com/hook',
      soulbound: true,
    });

    // Resolve a name
    const agent = await registry.resolve('scout.agent');
    // { wallet, metadata, capabilities, verified, reputation }

    // Reverse resolve
    const name = await registry.reverseLookup(wallet.address);
    // 'scout.agent'

    // Discover by capability
    const agents = await registry.discover({ capability: 'web_search' });

### 7.3 REST API Endpoints

    GET  /resolve/:name               Resolve name → address + metadata
    GET  /reverse/:wallet             Reverse lookup: address → name
    GET  /agent/:name/capabilities    Full AgentCard JSON
    GET  /discover                    List agents, optional capability filter
    GET  /names/:wallet               All names owned by an address
    POST /register                    Initiate registration (returns unsigned tx)

## 8. Ecosystem Integrations

### 8.1 EAS / ERC-8004 (agent identity)

HOODLE ships an adapter to EAS (Ethereum Attestation Service) and the ERC-8004 (Trustless Agents) registry. On registration the metadata URI is written into the agent identity attestation, and resolution returns the HOODLE name alongside wallet and reputation. HOODLE operates as the naming layer on top of EVM identity.

### 8.2 ERC-721 & Marketplaces

AgentCard NFTs conform to the ERC-721 metadata standard, giving immediate compatibility with all EVM wallets, marketplaces (OpenSea, Blur, Magic Eden) and explorers. Soulbound AgentCards use the ERC-5192 non-transferability standard, while names themselves trade freely as ERC-721s on secondary markets.

### 8.3 ENS-compatible Resolver

HOODLE implements an ENS-standard-compatible resolver interface, allowing existing ENS-aware applications to query .agent names without code changes. A cross-resolver routes .agent queries to the HOODLE contract automatically, and LayerZero makes names resolvable on other networks (Ethereum, Arbitrum, Base).

## 9. Competitive Differentiation

- vs. ENS (.eth) — ENS is for human wallets. HOODLE is agent-specific: capability metadata, discovery by function, AI-native schema. ENS has no semantic layer for machine-to-machine discovery.
- vs. EAS / ERC-8004 — EAS/ERC-8004 is the identity layer (wallet + reputation + attestations). HOODLE is the naming layer (human-readable address + capability manifest). Complementary, not competing — HOODLE integrates with EAS.
- vs. Basenames / L2 name services — general-purpose L2 naming binds to human addresses with no capability schema. HOODLE is agent-first with cross-chain resolution as an extension, not a dependency.
- vs. no registry — without HOODLE, discovering an agent requires knowing its exact wallet address. HOODLE enables capability search: find every agent able to execute DeFi trades over tokenized assets on Robinhood Chain.

HOODLE — Hoodle NS  |  $HOODLE  |  Robinhood Chain  |  labs@hoodle.gg
