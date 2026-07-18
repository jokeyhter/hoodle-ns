import { mainnet, arbitrum, base } from '@reown/appkit/networks';
import type { AppKitNetwork } from '@reown/appkit/networks';
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi';
import { defineChain } from 'viem';

// Public Reown project id (safe to expose). Falls back to the operator-provided
// key so the connect flow works out of the box.
export const projectId =
  process.env.NEXT_PUBLIC_PROJECT_ID || '4b302450b8cf7bb81541c85f8680ae23';

if (!projectId) {
  throw new Error('NEXT_PUBLIC_PROJECT_ID is not defined');
}

/**
 * Robinhood Chain (Arbitrum Orbit L2). The public RPC isn't live yet — the
 * network is added to the wallet modal only once the operator provides
 * NEXT_PUBLIC_ROBINHOOD_CHAIN_ID + NEXT_PUBLIC_ROBINHOOD_RPC. Until then the
 * demo payment/registration flows run on the real Arbitrum One (the stack
 * Robinhood Chain settles through) so every transaction is genuinely on-chain.
 */
const RH_CHAIN_ID = Number(process.env.NEXT_PUBLIC_ROBINHOOD_CHAIN_ID || 0);
const RH_RPC = process.env.NEXT_PUBLIC_ROBINHOOD_RPC || '';

export const robinhoodChain =
  RH_CHAIN_ID && RH_RPC
    ? defineChain({
        id: RH_CHAIN_ID,
        name: 'Robinhood Chain',
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
        rpcUrls: { default: { http: [RH_RPC] } },
        blockExplorers: process.env.NEXT_PUBLIC_ROBINHOOD_EXPLORER
          ? {
              default: {
                name: 'Robinhood Explorer',
                url: process.env.NEXT_PUBLIC_ROBINHOOD_EXPLORER,
              },
            }
          : undefined,
      })
    : null;

// Robinhood Chain first when configured — it becomes the default network.
export const networks = (robinhoodChain
  ? [robinhoodChain, arbitrum, mainnet, base]
  : [arbitrum, mainnet, base]) as unknown as [AppKitNetwork, ...AppKitNetwork[]];

export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks,
  ssr: true,
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;
