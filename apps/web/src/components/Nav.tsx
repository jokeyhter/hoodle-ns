'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import ConnectButton from './ConnectButton';
import ThemeToggle from './ThemeToggle';

const LINKS = [
  { href: '/explore', label: 'Explore' },
  { href: '/register', label: 'Register' },
  { href: '/buy', label: 'Pay' },
  { href: '/stats', label: 'Stats' },
  { href: '/docs', label: 'Docs' },
];

const HOODLE_CA = '0x654b4921f486866954a0602c6ab568520ab1d7be';

function CopyCa() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      data-hot
      onClick={() => {
        navigator.clipboard?.writeText(HOODLE_CA).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
      title="Copy contract address"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--ink-1)',
        fontFamily: 'inherit',
        fontSize: 'inherit',
        padding: 0,
      }}
    >
      <span style={{ letterSpacing: '0.01em' }}>{HOODLE_CA}</span>
      <span style={{ color: 'var(--accent)' }}>{copied ? '✓ copied' : '⧉ copy'}</span>
    </button>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        transition: 'background 0.3s, border-color 0.3s, backdrop-filter 0.3s',
        background: scrolled ? 'var(--nav-bg)' : 'transparent',
        backdropFilter: scrolled ? 'blur(14px) saturate(1.1)' : 'none',
        borderBottom: `1px solid ${scrolled ? 'var(--line)' : 'transparent'}`,
      }}
    >
      <nav
        className="container-app"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          height: 68,
        }}
      >
        {/* wordmark */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }} data-hot>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Hoodle NS" width={28} height={28} style={{ display: 'block', borderRadius: 7 }} />
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 17,
              letterSpacing: '0.22em',
              fontWeight: 800,
            }}
          >
            HOODLE
          </span>
        </Link>

        {/* center links */}
        <div
          style={{
            display: 'flex',
            gap: 4,
            marginLeft: 24,
          }}
          className="nav-links"
        >
          {LINKS.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + '/');
            return (
              <Link
                key={l.href}
                href={l.href}
                data-hot
                className="mono"
                style={{
                  fontSize: 12.5,
                  letterSpacing: '0.04em',
                  padding: '8px 13px',
                  borderRadius: 99,
                  color: active ? 'var(--accent-ink)' : 'var(--ink-1)',
                  background: active ? 'var(--accent)' : 'transparent',
                  transition: 'color 0.18s, background 0.18s',
                }}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* network badge */}
          <div
            className="chip"
            style={{ height: 38 }}
            title="Robinhood Chain — Ethereum L2 (Arbitrum Orbit)"
          >
            <span className="live-dot" style={{ width: 7, height: 7 }} />
            <span className="chain-label">Robinhood Chain</span>
          </div>

          <a
            href="https://github.com/jokeyhter/hoodle-ns"
            target="_blank"
            rel="noopener noreferrer"
            data-hot
            className="chip"
            title="Source on GitHub"
            style={{ height: 38, width: 38, padding: 0, justifyContent: 'center', color: 'var(--ink-0)' }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58 0-.29-.01-1.05-.02-2.06-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.39 1.24-3.23-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.92 1.23 3.23 0 4.62-2.81 5.64-5.49 5.94.43.37.82 1.1.82 2.22 0 1.61-.02 2.9-.02 3.29 0 .32.22.7.83.58C20.57 22.29 24 17.79 24 12.5 24 5.87 18.63.5 12 .5Z" />
            </svg>
          </a>

          <ThemeToggle />
          <ConnectButton variant="nav" />
        </div>
      </nav>

      {/* contract address — CA, always visible under the nav */}
      <div
        style={{
          borderTop: `1px solid ${scrolled ? 'var(--line)' : 'transparent'}`,
          background: scrolled ? 'var(--nav-bg)' : 'transparent',
          transition: 'background 0.3s, border-color 0.3s',
        }}
      >
        <div
          className="container-app mono"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            height: 30,
            fontSize: 11.5,
            color: 'var(--ink-2)',
          }}
        >
          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>$HOODLE CA</span>
          <CopyCa />
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .nav-links { display: none !important; }
          .chain-label { display: none; }
        }
      `}</style>
    </header>
  );
}
