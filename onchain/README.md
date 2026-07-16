# HOODLE · on-chain contracts

The full Hoodle NS stack for **Robinhood Chain** (Arbitrum Orbit / EVM), written in
dependency-free Solidity 0.8.24 and built with [Foundry](https://book.getfoundry.sh).

| Contract | What it is |
|---|---|
| [`HoodleRegistry.sol`](./src/HoodleRegistry.sol) | The `.agent` namespace. Names are ERC-721 tokens with `tokenId = uint256(namehash(name))` (ENS-compatible EIP-137 namehash). Tiered ETH pricing (0.2 / 0.04 / 0.004 ETH by label length), 1-year expiry + 30-day grace for non-premium names, verified flag (0.002 ETH), owner-signed resolver/metadata updates, two-signature wallet linking, reverse resolution, and the **40% treasury / 30% stakers / 25% buyback-burn / 5% category-owner** fee split from the spec (cd.md §4.2). No admin keys. |
| [`HoodleAgentCard.sol`](./src/HoodleAgentCard.sol) | The capability-manifest NFT (ERC-721). One card per name, mintable only by the name owner, optionally **soulbound per ERC-5192** (`locked()`, `Locked` event, transfers revert). |
| [`HoodleToken.sol`](./src/HoodleToken.sol) | `$HOODLE` — plain ERC-20, fixed 1B supply, `burn()` for the buyback-and-burn sink. |
| [`HoodleStaking.sol`](./src/HoodleStaking.sol) | Stake `$HOODLE` → receive the 30% ETH revenue share (per-share accrual) and unlock the 25% registration discount, which the registry checks via `stakedOf()`. |

## Build & test

```bash
forge build
forge test -vv
```

20 tests cover the EIP-137 namehash vectors, all three pricing tiers, permanent
premium names, the full 40/30/25/5 fee split, staker discount, overpay refunds,
expiry + grace recycling, two-signature wallet linking, ERC-5192 locking and the
staking revenue-share math.

## Live deployment — Robinhood Chain mainnet (chain id 4663)

| Contract | Address |
|---|---|
| HoodleRegistry | [`0x785a1148d782b31f3b7594721f7333741bec6149`](https://robinhoodchain.blockscout.com/address/0x785a1148d782b31f3b7594721f7333741bec6149) |
| HoodleAgentCard | [`0xc185970352118e1474b0b2cce43fabe7c90f3f7f`](https://robinhoodchain.blockscout.com/address/0xc185970352118e1474b0b2cce43fabe7c90f3f7f) |
| HoodleToken ($HOODLE) | [`0x5b0ec0f84ce5c173ff8b5a6d44929e12a5447225`](https://robinhoodchain.blockscout.com/address/0x5b0ec0f84ce5c173ff8b5a6d44929e12a5447225) |
| HoodleStaking | [`0xbec02f6bdb983798e39eef3a52333c4b79a7c65c`](https://robinhoodchain.blockscout.com/address/0xbec02f6bdb983798e39eef3a52333c4b79a7c65c) |

RPC `https://rpc.mainnet.chain.robinhood.com` · explorer `https://robinhoodchain.blockscout.com` · deployed 2026-07-19.

## Deploy

```bash
export TREASURY=0x…        # protocol treasury (multisig)
export BUYBACK_VAULT=0x…   # buyback & burn vault

forge script script/Deploy.s.sol \
  --rpc-url $ROBINHOOD_RPC \
  --private-key $DEPLOYER_KEY \
  --broadcast
```

Deployment order (handled by the script): `HoodleToken` → `HoodleStaking(token)` →
`HoodleRegistry(treasury, staking, buybackVault)` → `HoodleAgentCard(registry)`.

After deploying, point the app at the contracts:

```
# apps/api  — indexes real NameRegistered logs
HOODLE_REGISTRY=0x…
ROBINHOOD_RPC=https://…

# apps/web  — switches register/pay flows to real on-chain mode
NEXT_PUBLIC_HOODLE_REGISTRY=0x…
NEXT_PUBLIC_HOODLE_TOKEN=0x…
```

The API indexer scans `NameRegistered(bytes32 indexed node, address indexed owner,
string name, uint256 expiry)` logs and pins real registrations above the demo
simulation; the web app's register flow sends a real `register()` transaction the
moment `NEXT_PUBLIC_HOODLE_REGISTRY` is set.
