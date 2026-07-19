'use client';

import Link from 'next/link';
import {
  Hexagon,
  Landmark,
  CandlestickChart,
  Radar,
  ShieldAlert,
  MessagesSquare,
  Server,
  Search,
  Database,
  Gamepad2,
  Gem,
  Vote,
  type LucideIcon,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/categories';
import { MagicCard } from '@/components/ui/magic-card';

const ICONS: Record<string, LucideIcon> = {
  defi: Hexagon,
  rwa: Landmark,
  trading: CandlestickChart,
  oracle: Radar,
  security: ShieldAlert,
  social: MessagesSquare,
  infra: Server,
  research: Search,
  data: Database,
  gaming: Gamepad2,
  nft: Gem,
  dao: Vote,
};

export default function CategoryGrid({
  counts = {},
}: {
  counts?: Record<string, number>;
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: 14,
      }}
    >
      {CATEGORIES.filter((c) => c.key !== 'base').map((c) => {
        const Icon = ICONS[c.key] ?? Hexagon;
        return (
          <Link key={c.key} href={`/explore?category=${c.key}`} data-hot style={{ display: 'block' }}>
            <MagicCard
              className="rounded-[18px]"
              gradientSize={190}
              gradientColor="var(--accent-deep)"
              gradientFrom="var(--accent)"
              gradientTo="var(--accent-dim)"
              gradientOpacity={0.55}
            >
              <div style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span
                    style={{
                      color: c.color,
                      width: 38,
                      height: 38,
                      display: 'grid',
                      placeItems: 'center',
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                      background: 'var(--bg-2)',
                    }}
                  >
                    <Icon size={19} strokeWidth={1.8} />
                  </span>
                  {counts[c.key] != null && (
                    <span className="mono tnum" style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                      {counts[c.key]}
                    </span>
                  )}
                </div>
                <div className="mono" style={{ marginTop: 14, fontSize: 14, color: 'var(--ink-0)' }}>
                  {c.tld}
                </div>
                <div style={{ marginTop: 6, fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 1.5 }}>
                  {c.blurb}
                </div>
              </div>
            </MagicCard>
          </Link>
        );
      })}
    </div>
  );
}
