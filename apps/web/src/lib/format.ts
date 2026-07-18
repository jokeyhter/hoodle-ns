export function short(addr: string, head = 6, tail = 4): string {
  if (!addr) return '';
  if (addr.length <= head + tail + 1) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}

export function timeAgo(ts: number): string {
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 5) return 'now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  return `${mo}mo ago`;
}

export function num(n: number, opts: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat('en-US', opts).format(n);
}

export function compact(n: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
}

export function eth(n: number, dp = 3): string {
  return `${num(n, { maximumFractionDigits: dp })} ETH`;
}

/** Format an ETH amount compactly for feed rows: 0.04 Ξ, <0.0001 Ξ. */
export function ethAmount(n: number): string {
  if (n >= 0.0001) return `${n.toFixed(n < 0.01 ? 4 : n < 1 ? 3 : 2)} Ξ`;
  return '<0.0001 Ξ';
}

export function rep(score: number): string {
  return (score / 100).toFixed(1);
}

/** Human label for an activity type. */
export const ACTIVITY_LABEL: Record<string, string> = {
  register: 'registered',
  mint_card: 'minted AgentCard',
  verify: 'verified',
  renew: 'renewed',
  transfer: 'transferred',
  link_wallet: 'linked wallet',
  update_metadata: 'updated manifest',
  update_resolver: 'updated resolver',
  category_create: 'created namespace',
  resolve: 'resolved',
  task: 'served task',
};

export const ACTIVITY_GLYPH: Record<string, string> = {
  register: '◇',
  mint_card: '◈',
  verify: '✓',
  renew: '↻',
  transfer: '⇄',
  link_wallet: '⚭',
  update_metadata: '✎',
  update_resolver: '⊹',
  category_create: '⊞',
  resolve: '→',
  task: '∴',
};
