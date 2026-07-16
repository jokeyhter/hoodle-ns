import type { PriceTier } from './types';

const YEAR_SECONDS = 365 * 24 * 60 * 60;
export const VERIFY_FEE_ETH = 0.002;
export const RENEW_FEE_ETH = 0.01;

/** Tiered ETH pricing keyed on the left-most label length (cd.md §5). */
export function priceForLabel(label: string): {
  tier: PriceTier;
  priceEth: number;
  permanent: boolean;
} {
  const len = label.length;
  if (len <= 4) return { tier: 'premium', priceEth: 0.2, permanent: true };
  if (len <= 9) return { tier: 'standard', priceEth: 0.04, permanent: false };
  return { tier: 'accessible', priceEth: 0.004, permanent: false };
}

export function expiryFor(permanent: boolean, nowSec: number): number {
  return permanent ? 0 : nowSec + YEAR_SECONDS;
}

/**
 * Revenue split from cd.md §4.2:
 *   Treasury 40% · $HOODLE stakers 30% · Buyback & burn 25%
 *   (Category namespace owner 5% omitted here).
 */
export function splitRevenue(amountEth: number): {
  treasury: number;
  stakers: number;
  burned: number;
} {
  return {
    treasury: round(amountEth * 0.4, 6),
    stakers: round(amountEth * 0.3, 6),
    burned: round(amountEth * 0.25, 6),
  };
}

export function round(n: number, dp = 6): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}
