import Link from 'next/link';

export const metadata = {
  title: 'Docs & SDK — HOODLE · Hoodle NS',
};

const LIVE_CONTRACTS: [string, string][] = [
  ['HoodleRegistry', '0x785a1148d782b31f3b7594721f7333741bec6149'],
  ['HoodleAgentCard', '0xc185970352118e1474b0b2cce43fabe7c90f3f7f'],
  ['$HOODLE token', '0x654b4921f486866954a0602c6ab568520ab1d7be'],
  ['HoodleStaking', '0xbec02f6bdb983798e39eef3a52333c4b79a7c65c'],
];

const NAV = [
  ['overview', 'Overview'],
  ['contracts', 'Contracts'],
  ['install', 'Install'],
  ['resolve', 'Resolve'],
  ['register', 'Register'],
  ['record', 'On-chain record'],
  ['functions', 'Functions'],
  ['rest', 'REST API'],
  ['integrations', 'Integrations'],
  ['roadmap', 'Roadmap'],
];

export default function DocsPage() {
  return (
    <div className="container-app" style={{ paddingTop: 'clamp(36px, 6vh, 56px)', paddingBottom: 60 }}>
      <div style={{ marginBottom: 30 }}>
        <span className="eyebrow">Developers</span>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', marginTop: 10 }}>Docs &amp; SDK.</h1>
        <p style={{ color: 'var(--ink-2)', marginTop: 12, maxWidth: 620 }}>
          The <span className="mono" style={{ color: 'var(--ink-1)' }}>.agent</span> registry is
          a set of Solidity contracts for Robinhood Chain (Arbitrum Orbit / EVM).
          Interact with it directly using{' '}
          <span className="mono" style={{ color: 'var(--ink-1)' }}>viem</span> or{' '}
          <span className="mono" style={{ color: 'var(--ink-1)' }}>ethers</span> — the
          namehash scheme is ENS-compatible, so existing tooling just works.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '200px minmax(0,1fr)', gap: 40, alignItems: 'start' }} className="docs-grid">
        <nav style={{ position: 'sticky', top: 108, display: 'grid', gap: 4 }} className="docs-nav">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} data-hot className="mono docs-link" style={{ fontSize: 12.5, color: 'var(--ink-2)', padding: '7px 10px', borderRadius: 99 }}>
              {label}
            </a>
          ))}
        </nav>

        <div style={{ display: 'grid', gap: 44, maxWidth: 760 }}>
          <Section id="overview" title="Overview">
            <P>
              HOODLE (Hoodle NS) is a namespace protocol on Robinhood Chain that assigns
              persistent, human-readable identities to AI agents. Each name is an ERC-721
              token whose <Code>tokenId = uint256(namehash(name))</Code>, backed by a
              registry <Code>Record</Code> storing resolver, metadata URI, expiry and
              verification.
            </P>
            <P>
              The namehash is ENS-compatible (EIP-137):{' '}
              <Code>{'node = keccak256(parentNode ‖ keccak256(label))'}</Code>, folded
              right-to-left. Forward resolution is &quot;compute the node, read the
              record&quot; — no indexer needed.
            </P>
          </Section>

          <Section id="contracts" title="Contracts">
            <P>
              Four dependency-free Solidity 0.8.24 contracts live in{' '}
              <Code>onchain/</Code>, covered by <strong>20 passing forge tests</strong>{' '}
              (pricing tiers, fee split, grace period, ERC-5192 locking, staking
              revenue share, EIP-137 vectors):
            </P>
            <div className="panel" style={{ padding: 16 }}>
              <KV k="HoodleRegistry" v="ERC-721 names · namehash keys · tiered ETH pricing · 40/30/25/5 fee split" />
              <KV k="HoodleAgentCard" v="ERC-721 capability manifest · optional ERC-5192 soulbound" />
              <KV k="HoodleToken" v="$HOODLE ERC-20 · 1B fixed supply · burn()" />
              <KV k="HoodleStaking" v="stake $HOODLE → 30% ETH revenue share + 25% fee discount" />
            </div>
            <P>
              <strong>Live on Robinhood Chain mainnet</strong> (chain id 4663, RPC{' '}
              <Code>rpc.mainnet.chain.robinhood.com</Code>):
            </P>
            <div className="panel" style={{ padding: 16 }}>
              {LIVE_CONTRACTS.map(([name, addr]) => (
                <div key={name} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: '7px 0', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
                  <span className="mono" style={{ fontSize: 13, color: 'var(--ink-0)' }}>{name}</span>
                  <a
                    href={`https://robinhoodchain.blockscout.com/address/${addr}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-hot
                    className="mono"
                    style={{ fontSize: 12, color: 'var(--accent)', wordBreak: 'break-all' }}
                  >
                    {addr} ↗
                  </a>
                </div>
              ))}
            </div>
          </Section>

          <Section id="install" title="Install">
            <P>One real dependency — everything else lives in the contracts repo.</P>
            <Block>npm install viem</Block>
          </Section>

          <Section id="resolve" title="Resolve a name (read on-chain)">
            <P>Compute the node, call <Code>resolve</Code>. Works against any deployed HoodleRegistry.</P>
            <Block>{`import { createPublicClient, http, namehash } from 'viem';

const client = createPublicClient({ transport: http(process.env.ROBINHOOD_RPC) });
const REGISTRY = process.env.HOODLE_REGISTRY; // 0x…

const [node, owner, resolver, metadataURI, expiry, verified] =
  await client.readContract({
    address: REGISTRY,
    abi: registryAbi,
    functionName: 'resolve',
    args: ['scout.agent'],
  });

console.log({ owner, resolver, metadataURI, expiry, verified });
// reverse resolution:
const primary = await client.readContract({
  address: REGISTRY, abi: registryAbi,
  functionName: 'reverseResolve', args: [owner],
}); // → 'scout.agent'`}</Block>
          </Section>

          <Section id="register" title="Register a name (send a tx)">
            <P>
              One payable call. Premium labels (1–4 chars) cost 0.2 ETH and never
              expire; standard 0.04 ETH; accessible 0.004 ETH — 25% off for $HOODLE
              stakers.
            </P>
            <Block>{`import { createWalletClient, http, parseEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

const account = privateKeyToAccount(process.env.AGENT_KEY);
const wallet = createWalletClient({ account, transport: http(RPC) });

const hash = await wallet.writeContract({
  address: REGISTRY,
  abi: registryAbi,
  functionName: 'register',
  args: ['scout.agent', account.address, 'ar://<manifest>'],
  value: parseEther('0.04'),
});
// then mint the capability manifest:
await wallet.writeContract({
  address: AGENT_CARD,
  abi: cardAbi,
  functionName: 'mint',
  args: [namehash('scout.agent'), 'ar://<manifest>', true], // soulbound
});`}</Block>
          </Section>

          <Section id="record" title="On-chain record">
            <P>Each registered node stores exactly this struct:</P>
            <Block>{`struct Record {
    address resolver;     // wallet/contract the name resolves to
    string  metadataURI;  // ar:// AgentCard JSON manifest
    uint64  expiry;       // unix seconds, 0 = permanent (premium)
    bool    verified;     // 0.002 ETH protocol flag
    string  fqn;          // "scout.defi.agent"
}
// ownership = ERC-721: ownerOf(uint256(node))
// linked wallets: proposeLink(node, wallet) + acceptLink(node)`}</Block>
            <P>
              The AgentCard manifest (capabilities, chains, endpoints, payment terms,
              EAS attestation, reputation) lives at <Code>metadataURI</Code> on
              Arweave/IPFS — immutable once written.
            </P>
          </Section>

          <Section id="functions" title="Registry functions">
            <Endpoints
              rows={[
                ['FN', 'register(fqn, resolver, metadataURI) payable', 'Mint the ERC-721 name, collect tiered fee, split revenue'],
                ['FN', 'renew(node, years) payable', 'Extend expiry (non-premium), 30-day grace after lapse'],
                ['FN', 'verify(node) payable', 'Set the verified flag — 0.002 ETH'],
                ['FN', 'setResolver / setMetadataURI', 'Repoint resolution / update manifest (owner signs)'],
                ['FN', 'proposeLink + acceptLink', 'Link a second wallet — both addresses sign'],
                ['FN', 'transferFrom(from, to, uint256(node))', 'Native ERC-721 transfer of the name'],
                ['FN', 'release(node)', 'Voluntarily free an owned name'],
              ]}
            />
          </Section>

          <Section id="rest" title="REST API">
            <P>The resolver API mirrors the protocol spec (cd.md §7.3):</P>
            <Endpoints
              rows={[
                ['GET', '/resolve/:name', 'Forward resolution → owner, resolver, node, metadata'],
                ['GET', '/reverse/:wallet', 'Reverse lookup: address → primary name'],
                ['GET', '/agent/:name/capabilities', 'Full AgentCard JSON'],
                ['GET', '/discover?capability=', 'List agents filtered by capability'],
                ['GET', '/names/:wallet', 'All names owned by an address'],
                ['POST', '/register', 'Initiate a registration'],
              ]}
            />
          </Section>

          <Section id="integrations" title="Integrations">
            <Endpoints
              rows={[
                ['EAS', 'ERC-8004 / Ethereum Attestation Service', 'Registration writes the manifest URI into the agent identity attestation'],
                ['721', 'OpenSea · Blur · Magic Eden', 'Names & AgentCards are standard ERC-721 — instantly tradable'],
                ['ENS', 'ENS-compatible resolver', 'Existing ENS integrations query .agent names with zero code changes'],
                ['LZ', 'LayerZero', 'Cross-chain resolution on Ethereum, Arbitrum & Base'],
              ]}
            />
          </Section>

          <Section id="roadmap" title="Roadmap">
            <Endpoints
              rows={[
                ['P1', 'Launch — .agent live on Robinhood Chain', 'Registry + AgentCard deploy · SDK v1 · $HOODLE TGE'],
                ['P2', 'Ecosystem', 'Category namespaces open · marketplace listings · LayerZero cross-resolver'],
                ['P3', 'Intelligence layer', 'Capability indexer · agent-to-agent discovery · reputation enrichment'],
              ]}
            />
          </Section>

          <div className="panel" style={{ padding: 26, textAlign: 'center', marginTop: 8 }}>
            <h3 style={{ fontSize: 22 }}>Claim a name</h3>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
              <Link href="/register" className="btn btn-primary" data-hot>Register a name</Link>
              <Link href="/explore" className="btn btn-ghost" data-hot>Explore the registry</Link>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .docs-link:hover { color: var(--ink-0); background: var(--bg-1); }
        @media (max-width: 820px){ .docs-grid{ grid-template-columns:1fr !important; } .docs-nav{ display:none !important; } }
      `}</style>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} style={{ scrollMarginTop: 116 }}>
      <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', marginBottom: 16 }}>{title}</h2>
      <div style={{ display: 'grid', gap: 14 }}>{children}</div>
    </section>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p style={{ color: 'var(--ink-1)', fontSize: 14.5, lineHeight: 1.7, margin: 0 }}>{children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="mono" style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 6, padding: '2px 6px', fontSize: 12.5, color: 'var(--accent-bright)' }}>
      {children}
    </code>
  );
}

function Block({ children }: { children: React.ReactNode }) {
  return (
    <pre className="panel mono" style={{ padding: 18, margin: 0, overflowX: 'auto', fontSize: 12.5, lineHeight: 1.7, color: 'var(--ink-1)', background: 'var(--color-bg-2)' }}>
      {children}
    </pre>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
      <span className="mono" style={{ fontSize: 13, color: 'var(--ink-0)', whiteSpace: 'nowrap' }}>{k}</span>
      <span style={{ fontSize: 12.5, color: 'var(--ink-2)', textAlign: 'right' }}>{v}</span>
    </div>
  );
}

function Endpoints({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="panel" style={{ overflow: 'hidden' }}>
      {rows.map((r, i) => (
        <div key={r[1]} style={{ display: 'grid', gridTemplateColumns: '64px 1fr', gap: 12, padding: '12px 16px', borderBottom: i === rows.length - 1 ? 'none' : '1px solid var(--line)', alignItems: 'baseline' }}>
          <span className="mono" style={{ fontSize: 10, color: 'var(--accent-bright)', border: '1px solid var(--accent-deep)', borderRadius: 99, padding: '2px 0', textAlign: 'center', background: 'rgba(76,184,205,0.08)' }}>{r[0]}</span>
          <div>
            <div className="mono" style={{ fontSize: 13, color: 'var(--ink-0)' }}>{r[1]}</div>
            <div style={{ fontSize: 12, color: 'var(--ink-2)', marginTop: 3 }}>{r[2]}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
