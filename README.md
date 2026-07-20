# HOODLE · Hoodle NS

**Namespace Protocol for AI Agents on Robinhood Chain.**
Claim human-readable `name.agent` handles for autonomous agents as ERC-721 names keyed by the ENS-compatible namehash, mint a capability-rich **AgentCard** NFT (optionally soulbound per ERC-5192), and get discovered by function — like ENS, but built for machines trading tokenized assets.

> `$HOODLE` · Robinhood Chain (Ethereum L2, Arbitrum Orbit) · 2026 · a full-stack reference implementation of the concept in [`cd.md`](./cd.md).

---

## ✦ What this is

A production-grade web experience + working backend + real Solidity contracts for the Hoodle NS protocol:

- **Frontend** — Next.js 15 (App Router, React 19) with a bespoke *market-terminal* design system: near-black canvas with a green cast, a single signal-green accent (`#00C805`), **Sora** display + **IBM Plex Mono** everywhere a handle/number appears, a live **market-sparkline canvas** backdrop (tokenized-asset price traces — on-brand for an RWA chain), a **⌘K command palette**, smooth scroll, scramble/typewriter text and a warm "feather" light theme.
- **Backend** — NestJS 11 REST API mirroring the protocol spec (`/resolve`, `/reverse`, `/discover`, `/register`, …) over a **crash-safe persisted store**, with a dependency-free **keccak-256 / EIP-137 namehash** implementation (verified against the standard vectors) and an **EVM log indexer** that surfaces real `NameRegistered` events once the registry is deployed.
- **Contracts** — four dependency-free Solidity 0.8.24 contracts in [`onchain/`](./onchain): `HoodleRegistry` (ERC-721 names, tiered ETH pricing, 40/30/25/5 fee split, grace periods, no admin keys), `HoodleAgentCard` (ERC-5192 soulbound option), `HoodleToken` ($HOODLE ERC-20) and `HoodleStaking` (30% ETH revenue share + 25% discount). **20 passing forge tests.**
- **Live simulation** — a population of human-like "agents" that continuously register, verify, renew, transfer, mint AgentCards and serve tasks. The state is **persisted to disk and resumes across restarts** — it never resets.
- **Connect Wallet** — the official **Reown AppKit** modal (wagmi/EVM adapter), featuring the real EVM wallets (MetaMask, Coinbase Wallet, Rainbow…) with their **official logos**. Payments are real on-chain ETH transfers on the connected network.

## ✦ Stack

| Layer | Tech |
|---|---|
| Web | Next.js 15 · React 19 · TypeScript · Tailwind v4 · framer-motion · cmdk · lenis |
| Wallet | Reown AppKit `@reown/appkit` + `@reown/appkit-adapter-wagmi` · wagmi · viem |
| Icons | `@web3icons/react` (official wallet + token logos, MIT) |
| API | NestJS 11 · `@nestjs/schedule` · dependency-free atomic JSON store · pure-TS keccak-256 |
| Contracts | Solidity 0.8.24 · Foundry (forge build / test / script) · zero external deps |
| Fonts | Sora · IBM Plex Mono · Manrope (all OFL, self-hosted via `next/font`) |

## ✦ Run it

```bash
# from the repo root
npm install          # installs both workspaces
npm run dev          # API on :4000, web on :3000 (concurrently)
```

Open **http://localhost:3000**.

Run individually:

```bash
npm run dev:api      # NestJS on http://localhost:4000/api
npm run dev:web      # Next.js on http://localhost:3000
```

Production:

```bash
npm run build
npm run start:api    # node dist
npm run start:web
```

Contracts:

```bash
cd onchain
forge test -vv       # 20 tests: pricing, fee split, ERC-5192, staking, EIP-137 vectors
```

### Environment

The web app ships with sensible defaults and needs no setup. To override, copy `apps/web/.env.example → apps/web/.env.local`:

```
NEXT_PUBLIC_PROJECT_ID=<your reown project id>   # default: provided key
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_HOODLE_REGISTRY=0x…                  # after deploy: real on-chain registration
NEXT_PUBLIC_HOODLE_TOKEN=0x…                     # after TGE: $HOODLE payment tab
NEXT_PUBLIC_TREASURY=0x…                         # ETH payment receiver
```

API env (`apps/api/.env.example`): `PORT`, `WEB_ORIGIN`, `HOODLE_DB`, plus `HOODLE_REGISTRY` + `ROBINHOOD_RPC` to index real on-chain registrations.

## ✦ On-chain mode

**The contracts are LIVE on Robinhood Chain mainnet** (chain id 4663, RPC `https://rpc.mainnet.chain.robinhood.com`) — see [`onchain/README.md`](./onchain/README.md) for addresses. With the env vars set (see `.env.example`s), the register flow sends real `register()` transactions, the $HOODLE tab does real ERC-20 transfers, and the API indexer pins real `NameRegistered` names above the simulation.

## ✦ The simulation (human-like, persistent)

The "bots" are designed to feel like a real, living user base — not a metronome:

- **Diurnal rhythm** — activity ebbs and flows with a 24-hour UTC curve (deep lull ~06:00, peak in the Americas evening).
- **Poisson arrivals** — events arrive with true exponential inter-arrival times + minute-to-minute jitter, plus occasional organic **bursts** ("fleet deployments").
- **Believable identities** — names composed from 50+ agent personas across 12 categories (`executor.defi.agent`, `trader.rwa.agent`, `sentinel.security.agent`…), with realistic capability sets, EIP-55 checksummed addresses, reputation distributions (Gaussian, verified agents skew higher) and ETH amounts.
- **Weighted behaviour** — verified, high-reputation agents serve most of the tasks; registrations taper as the namespace saturates (adoption S-curve).
- **Persistence** — every mutation is flushed to `apps/api/data/hoodle.json` via an **atomic write** (temp-file + rename). On restart the registry **resumes exactly where it left off** and replays an approximate amount of activity for the offline gap, so the world keeps turning.

Tunables live in [`apps/api/src/simulation/simulation.service.ts`](./apps/api/src/simulation/simulation.service.ts).

## ✦ API surface

```
GET  /api/resolve/:name             forward resolution → address + node + metadata
GET  /api/reverse/:wallet           reverse → primary name
GET  /api/agent/:name               full record + history + siblings
GET  /api/agent/:name/capabilities  AgentCard JSON
GET  /api/names/:wallet             names owned by an address
GET  /api/discover?capability=&category=
GET  /api/explore?q=&category=&tier=&verified=&sort=&page=
GET  /api/availability?name=&category=
GET  /api/leaderboard   /api/categories   /api/stats   /api/stats/timeline   /api/activity
POST /api/register      { label, category?, owner?, capabilities?, endpoint?, soulbound? }
POST /api/index/refresh re-index on-chain registrations
POST /api/rpc           EVM JSON-RPC proxy (key stays server-side)
```

## ✦ Pages

`/` landing · `/explore` registry directory · `/register` working claim flow · `/agent/[name]` AgentCard passport · `/stats` live telemetry · `/buy` pay with ETH / $HOODLE · `/docs` contracts, SDK & REST reference.

## ✦ Layout

```
hoodle/
├─ apps/
│  ├─ api/   NestJS — domain (keccak/namehash/EVM), store, registry, simulation, indexer
│  └─ web/   Next.js — app router pages, components, lib, Reown wagmi config/context
├─ onchain/  Solidity + Foundry — HoodleRegistry · HoodleAgentCard · HoodleToken · HoodleStaking
├─ screenshots/  (previous-generation captures; regenerate with scripts/shoot.js)
└─ cd.md     the protocol spec
```

## ✦ Production deployment

The app deploys in isolation on a shared VPS (see [`ecosystem.config.js`](./ecosystem.config.js)):

- Two **pm2** processes — `hoodle-api` (127.0.0.1:4137) and `hoodle-web` (:3137); app ports firewalled.
- An nginx vhost proxies `/` → web and `/api/` → api with a Let's Encrypt cert.
- Build-time `NEXT_PUBLIC_API_URL=https://<domain>/api` (browser) + runtime `API_INTERNAL_URL=http://127.0.0.1:4137/api` (SSR hits the API over localhost).

Redeploy: `npm install && npm run build` on the server, then `pm2 restart hoodle-api hoodle-web`.
