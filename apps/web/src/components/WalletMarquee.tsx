'use client';

import { WalletIcon, TokenIcon } from '@web3icons/react/dynamic';
import { Marquee } from '@/components/ui/marquee';

const ROW_A: { id: string; name: string }[] = [
  { id: 'metamask', name: 'MetaMask' },
  { id: 'rabby', name: 'Rabby' },
  { id: 'coinbase', name: 'Coinbase Wallet' },
  { id: 'rainbow', name: 'Rainbow' },
];
const ROW_B: { id: string; name: string }[] = [
  { id: 'trust', name: 'Trust' },
  { id: 'okx', name: 'OKX Wallet' },
  { id: 'ledger', name: 'Ledger' },
  { id: 'zerion', name: 'Zerion' },
];

function Item({ id, name }: { id: string; name: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '6px 20px',
        opacity: 0.82,
        border: '1px solid var(--line)',
        borderRadius: 99,
        background: 'var(--bg-1)',
      }}
    >
      <WalletIcon
        id={id}
        variant="branded"
        size={24}
        fallback={
          <span
            style={{
              width: 24,
              height: 24,
              borderRadius: 7,
              background: 'var(--bg-3)',
              display: 'inline-block',
            }}
          />
        }
      />
      <span className="mono" style={{ fontSize: 13, color: 'var(--ink-1)', whiteSpace: 'nowrap' }}>
        {name}
      </span>
    </span>
  );
}

export default function WalletMarquee() {
  return (
    <div style={{ position: 'relative', overflow: 'hidden', maskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)' }}>
      <Marquee pauseOnHover className="[--duration:34s] [--gap:0.9rem]">
        {ROW_A.map((w) => (
          <Item key={w.id} id={w.id} name={w.name} />
        ))}
      </Marquee>
      <Marquee pauseOnHover reverse className="[--duration:28s] [--gap:0.9rem]">
        {ROW_B.map((w) => (
          <Item key={w.id} id={w.id} name={w.name} />
        ))}
      </Marquee>
    </div>
  );
}

/** Small inline token chip (ETH / USDG / HOODLE) with official logo. */
export function TokenChip({ symbol }: { symbol: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <TokenIcon
        symbol={symbol}
        variant="branded"
        size={16}
        fallback={<span style={{ width: 16, height: 16 }} />}
      />
      <span className="mono" style={{ fontSize: 12 }}>{symbol}</span>
    </span>
  );
}
