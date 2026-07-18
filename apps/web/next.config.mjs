import { join } from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Monorepo: pin the file-tracing root to silence multi-lockfile inference.
  outputFileTracingRoot: join(import.meta.dirname, '..', '..'),
  // Reown AppKit / WalletConnect pull in optional node-only deps; exclude them
  // from the browser bundle (official Reown Next.js guidance).
  webpack: (config) => {
    config.externals.push('pino-pretty', 'lokijs', 'encoding');
    // Optional x402 payment deps of @coinbase/cdp-sdk (pulled in via wagmi
    // connectors) are not installed — stub them out of the bundle.
    config.resolve.alias = {
      ...config.resolve.alias,
      '@x402/core': false,
      '@x402/evm': false,
      '@x402/svm': false,
      // optional Tempo-wallet peer of @wagmi/core
      accounts: false,
      // optional peers of newer @wagmi/connectors
      '@metamask/connect-evm': false,
      porto: false,
    };
    return config;
  },
};

export default nextConfig;
