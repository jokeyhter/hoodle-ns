'use client';

import React, { type ReactNode } from 'react';
import { createAppKit } from '@reown/appkit/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { wagmiAdapter, wagmiConfig, projectId, networks } from '@/config';

const metadata = {
  name: 'HOODLE · Hoodle NS',
  description: 'Namespace Protocol for AI Agents on Robinhood Chain',
  url: 'https://hoodle.name',
  icons: ['https://hoodle.name/icon.svg'],
};

// EVM wallets pinned to the top of the modal (WalletConnect registry ids).
// Installed wallets still auto-detect via EIP-6963.
const FEATURED_WALLETS = [
  'c57ca95b47569778a828d19178114f4db188b89b763c899ba0be274e97267d96', // MetaMask
  'fd20dc426fb37566d803205b19bbc1d4096b248ac04548e3cfb6b3a38bd033aa', // Coinbase Wallet
  '1ae92b26df02f0abca6304df07debccd18262fdf5fe82daa81593582dac9a369', // Rainbow
];

// Created once at module scope so it never re-initialises across renders.
createAppKit({
  adapters: [wagmiAdapter],
  projectId,
  networks,
  metadata,
  themeMode: 'dark',
  featuredWalletIds: FEATURED_WALLETS,
  features: {
    analytics: false,
    email: false,
    socials: false,
  },
  themeVariables: {
    '--w3m-accent': '#4cb8cd',
    '--w3m-border-radius-master': '2px',
    '--w3m-font-family': 'IBM Plex Mono, ui-monospace, monospace',
  },
});

const queryClient = new QueryClient();

export default function AppKitProvider({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
