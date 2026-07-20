import Link from 'next/link';

export default function Footer() {
  return (
    <footer style={{ borderTop: '1px solid var(--line)', marginTop: 120 }}>
      <div
        className="container-app"
        style={{ padding: '56px 24px 40px' }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 40,
            justifyContent: 'space-between',
          }}
        >
          <div style={{ maxWidth: 320 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, letterSpacing: '0.22em', fontWeight: 800 }}>
              HOODLE
            </div>
            <p style={{ color: 'var(--ink-2)', fontSize: 13.5, marginTop: 14, lineHeight: 1.6 }}>
              Hoodle NS — the namespace &amp; identity layer for autonomous agents
              on Robinhood Chain. Human-readable names, capability manifests,
              on-chain discovery.
            </p>
            <div className="mono" style={{ marginTop: 14, fontSize: 11, color: 'var(--ink-3)' }}>
              $HOODLE · Robinhood Chain (Ethereum L2) · 2026
            </div>
          </div>

          <FooterCol
            title="Protocol"
            links={[
              ['Explore', '/explore'],
              ['Register', '/register'],
              ['Network stats', '/stats'],
              ['Pricing', '/#pricing'],
            ]}
          />
          <FooterCol
            title="Developers"
            links={[
              ['GitHub ↗', 'https://github.com/jokeyhter/hoodle-ns'],
              ['Docs & SDK', '/docs'],
              ['REST API', '/docs#rest'],
              ['Contracts', '/docs#contracts'],
            ]}
          />
          <FooterCol
            title="Ecosystem"
            links={[
              ['EAS / ERC-8004', '/docs#integrations'],
              ['ERC-721 markets', '/docs#integrations'],
              ['ENS resolver', '/docs#integrations'],
              ['$HOODLE staking', '/buy'],
            ]}
          />
        </div>

      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 14 }}>
        {title}
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
        {links.map(([label, href]) => (
          <li key={label}>
            <Link
              href={href}
              data-hot
              style={{ color: 'var(--ink-1)', fontSize: 13.5 }}
              className="footer-link"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
