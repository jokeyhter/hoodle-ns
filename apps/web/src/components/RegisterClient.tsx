'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppKit, useAppKitAccount } from '@reown/appkit/react';
import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { waitForTransactionReceipt } from '@wagmi/core';
import { formatUnits } from 'viem';
import { robinhoodChain, wagmiConfig } from '@/config';
import { api, API_BASE } from '@/lib/api';
import {
  ERC20_ABI,
  HOODLE_TOKEN_ADDRESS,
  PAYMASTER_ABI,
  PAYMASTER_ADDRESS,
  REGISTRY_ABI,
  REGISTRY_ADDRESS,
  TOKEN_DISCOUNT_PCT,
  explorerTx,
  hasPaymaster,
  hasRegistry,
  node as namehashOf,
  priceEthFor,
  priceWeiFor,
} from '@/lib/evm';
import { CATEGORIES } from '@/lib/categories';
import { capsFor } from '@/lib/capabilities';
import { short } from '@/lib/format';
import type { Availability } from '@/lib/types';
import Handle from './Handle';
import AgentAvatar from './AgentAvatar';

const SANITIZE = /[^a-z0-9-]/g;

interface Done {
  name: string;
  node: string;
  txHash?: string;
  explorer?: string;
  demo: boolean;
  paidToken?: string;
}

type PayMethod = 'eth' | 'token';

export default function RegisterClient({
  initialName = '',
  initialCategory = 'base',
}: {
  initialName?: string;
  initialCategory?: string;
}) {
  const { open } = useAppKit();
  const { address, isConnected } = useAppKitAccount();
  const { chain } = useAccount();
  const { writeContractAsync } = useWriteContract();

  const [label, setLabel] = useState(initialName);
  const [category, setCategory] = useState(initialCategory);
  const [caps, setCaps] = useState<string[]>([]);
  const [endpoint, setEndpoint] = useState('');
  const [soulbound, setSoulbound] = useState(false);
  const [avail, setAvail] = useState<Availability | null>(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done | null>(null);
  const [payMethod, setPayMethod] = useState<PayMethod>('eth');
  const debounce = useRef<ReturnType<typeof setTimeout>>(null);

  const tld = category === 'base' ? '.agent' : `.${category}.agent`;
  const catCaps = useMemo(() => capsFor(category), [category]);
  const fqn = `${label.trim()}${tld}`;
  const previewNode = label.trim() ? namehashOf(fqn) : '';
  const price = label.trim() ? priceEthFor(label.trim()) : 0;
  const discountedEth = Math.round(price * (1 - TOKEN_DISCOUNT_PCT / 100) * 1e6) / 1e6;

  // Live $HOODLE quote for the connected name from the paymaster.
  const { data: quote } = useReadContract({
    address: hasPaymaster ? (PAYMASTER_ADDRESS as `0x${string}`) : undefined,
    abi: PAYMASTER_ABI,
    functionName: 'quote',
    args: [fqn],
    query: { enabled: hasPaymaster && !!label.trim() },
  });
  const tokenAmount = quote ? (quote as readonly [bigint, bigint])[1] : undefined;
  const tokenAmountLabel =
    tokenAmount !== undefined
      ? Number(formatUnits(tokenAmount, 18)).toLocaleString(undefined, {
          maximumFractionDigits: 2,
        })
      : '…';

  // default capabilities when category changes
  useEffect(() => {
    setCaps(catCaps.slice(0, 3));
  }, [category, catCaps]);

  // live availability
  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    const clean = label.trim().toLowerCase();
    if (!clean) {
      setAvail(null);
      return;
    }
    setChecking(true);
    debounce.current = setTimeout(async () => {
      try {
        const res = await api.availability(clean, category === 'base' ? undefined : category);
        setAvail(res);
      } catch {
        setAvail(null);
      } finally {
        setChecking(false);
      }
    }, 260);
  }, [label, category]);

  const toggleCap = (c: string) =>
    setCaps((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c].slice(0, 8)));

  const canSubmit = !!label.trim() && !submitting;

  const submit = async () => {
    setError('');
    if (!isConnected || !address) {
      open({ view: 'Connect' });
      return;
    }
    if (!label.trim()) return;
    setSubmitting(true);
    const chainOpt = robinhoodChain ? { chainId: robinhoodChain.id } : {};
    const explorer =
      robinhoodChain?.blockExplorers?.default?.url ?? chain?.blockExplorers?.default?.url;
    try {
      if (hasPaymaster && payMethod === 'token' && tokenAmount !== undefined) {
        // Pay registration in $HOODLE at −25% via the paymaster.
        // 1) approve the paymaster to pull the quoted token amount
        const approveHash = await writeContractAsync({
          address: HOODLE_TOKEN_ADDRESS as `0x${string}`,
          abi: ERC20_ABI,
          functionName: 'approve',
          args: [PAYMASTER_ADDRESS as `0x${string}`, tokenAmount],
          ...chainOpt,
        });
        await waitForTransactionReceipt(wagmiConfig, { hash: approveHash });
        // 2) register — paymaster fronts the ETH fee, sends us the name NFT
        const hash = await writeContractAsync({
          address: PAYMASTER_ADDRESS as `0x${string}`,
          abi: PAYMASTER_ABI,
          functionName: 'registerWithToken',
          args: [fqn, address as `0x${string}`, ''],
          ...chainOpt,
        });
        await waitForTransactionReceipt(wagmiConfig, { hash });
        setDone({
          name: fqn,
          node: previewNode,
          txHash: hash,
          explorer,
          demo: false,
          paidToken: tokenAmountLabel,
        });
        fetch(`${API_BASE}/index/refresh`, { method: 'POST' }).catch(() => {});
      } else if (hasRegistry) {
        // Real on-chain registration against the deployed HoodleRegistry.
        const hash = await writeContractAsync({
          address: REGISTRY_ADDRESS as `0x${string}`,
          abi: REGISTRY_ABI,
          functionName: 'register',
          args: [fqn, address as `0x${string}`, ''],
          value: priceWeiFor(label.trim()),
          // wagmi prompts a network switch if the wallet is elsewhere
          ...chainOpt,
        });
        await waitForTransactionReceipt(wagmiConfig, { hash });
        setDone({
          name: fqn,
          node: previewNode,
          txHash: hash,
          explorer,
          demo: false,
        });
        // index the new on-chain name so it shows up in the registry right away
        fetch(`${API_BASE}/index/refresh`, { method: 'POST' }).catch(() => {});
      } else {
        // Contracts not yet deployed to Robinhood Chain — persist in the demo
        // registry (same record shape) so the flow works end-to-end today.
        const rec = await api.register({
          label: label.trim(),
          category: category === 'base' ? undefined : category,
          owner: address,
          capabilities: caps,
          endpoint: endpoint ? `https://${endpoint.replace(/^https?:\/\//, '')}` : undefined,
          soulbound,
        });
        setDone({ name: rec.name, node: rec.node, demo: true });
      }
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : String(e);
      setError(/reject|denied|cancel/i.test(m) ? 'Cancelled in wallet.' : m.slice(0, 180));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return <SuccessCard res={done} onReset={() => { setDone(null); setLabel(''); }} />;
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)', gap: 20 }} className="reg-grid">
      {/* form */}
      <div style={{ display: 'grid', gap: 18 }}>
        {/* name field */}
        <Field label="Agent name" hint="a–z, 0–9, hyphens · 1–32 chars">
          <div className="panel" style={{ display: 'flex', alignItems: 'center', padding: '0 16px', borderColor: avail?.available ? 'var(--accent-dim)' : 'var(--line-bright)' }}>
            <input
              value={label}
              autoFocus
              onChange={(e) => setLabel(e.target.value.toLowerCase().replace(SANITIZE, '').slice(0, 32))}
              placeholder="your-agent"
              spellCheck={false}
              className="mono"
              style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--ink-0)', fontSize: 20, height: 58 }}
            />
            <span className="mono" style={{ color: 'var(--ink-2)', fontSize: 17 }}>{tld}</span>
          </div>
          <div style={{ height: 18, marginTop: 8 }}>
            {label && (
              <span className="mono" style={{ fontSize: 12, color: checking ? 'var(--ink-2)' : avail?.available ? 'var(--accent-bright)' : 'var(--amber)' }}>
                {checking ? 'checking…' : avail?.available ? '● available' : '● taken — try another'}
              </span>
            )}
          </div>
        </Field>

        {/* category */}
        <Field label="Category namespace" hint="5% royalty to category owner">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button onClick={() => setCategory('base')} data-hot className={`chip ${category === 'base' ? 'chip-active' : ''}`} style={{ cursor: 'pointer' }}>
              base (.agent)
            </button>
            {CATEGORIES.filter((c) => c.key !== 'base').map((c) => (
              <button key={c.key} onClick={() => setCategory(c.key)} data-hot className={`chip ${category === c.key ? 'chip-active' : ''}`} style={{ cursor: 'pointer' }}>
                {c.glyph} .{c.key}
              </button>
            ))}
          </div>
        </Field>

        {/* capabilities */}
        <Field label="Capabilities" hint={`${caps.length} selected · max 8`}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {catCaps.map((c) => (
              <button key={c} onClick={() => toggleCap(c)} data-hot className={`chip ${caps.includes(c) ? 'chip-active' : ''}`} style={{ cursor: 'pointer' }}>
                {c}
              </button>
            ))}
          </div>
        </Field>

        {/* endpoint */}
        <Field label="Webhook endpoint" hint="optional">
          <div className="panel" style={{ display: 'flex', alignItems: 'center', padding: '0 16px' }}>
            <span className="mono" style={{ color: 'var(--ink-3)', fontSize: 13 }}>https://</span>
            <input
              value={endpoint.replace(/^https?:\/\//, '')}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="my-agent.com/hook"
              spellCheck={false}
              className="mono"
              style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--ink-0)', fontSize: 14, height: 48 }}
            />
          </div>
        </Field>

        {/* soulbound */}
        <button onClick={() => setSoulbound((s) => !s)} data-hot style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0 }}>
          <span style={{ width: 40, height: 23, borderRadius: 99, background: soulbound ? 'var(--accent-dim)' : 'var(--bg-3)', border: '1px solid var(--line-bright)', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
            <span style={{ position: 'absolute', top: 2, left: soulbound ? 19 : 2, width: 17, height: 17, borderRadius: '50%', background: soulbound ? 'var(--accent-ink)' : 'var(--ink-1)', transition: 'left 0.2s' }} />
          </span>
          <span>
            <span style={{ fontSize: 14, color: 'var(--ink-0)' }}>Soulbound AgentCard</span>
            <span style={{ display: 'block', fontSize: 12, color: 'var(--ink-2)', marginTop: 2 }}>
              Non-transferable (ERC-5192 locked). Binds identity to this agent.
            </span>
          </span>
        </button>
      </div>

      {/* summary */}
      <div style={{ position: 'sticky', top: 88, alignSelf: 'start' }}>
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <AgentAvatar seed={(avail?.node ?? 'hoodle').replace(/^0x/, '').slice(0, 16)} category={category} size={46} />
            <div style={{ minWidth: 0 }}>
              <Handle name={`${label || 'your-agent'}${tld}`} size={15} />
              <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 3 }}>
                {previewNode ? `node ${short(previewNode, 8, 6)}` : 'namehash derives as you type'}
              </div>
            </div>
          </div>

          {/* payment method toggle (first update: pay in $HOODLE at −25%) */}
          {hasPaymaster && (
            <>
              <div className="eyebrow" style={{ marginTop: 18, marginBottom: 10 }}>
                Pay with
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  data-hot
                  onClick={() => setPayMethod('eth')}
                  className="chip mono"
                  style={{
                    flex: 1,
                    height: 42,
                    cursor: 'pointer',
                    justifyContent: 'center',
                    borderColor: payMethod === 'eth' ? 'var(--accent)' : 'var(--line)',
                    background: payMethod === 'eth' ? 'var(--accent)' : 'var(--bg-1)',
                    color: payMethod === 'eth' ? 'var(--accent-ink)' : 'var(--ink-1)',
                  }}
                >
                  Ξ ETH
                </button>
                <button
                  data-hot
                  onClick={() => setPayMethod('token')}
                  className="chip mono"
                  style={{
                    flex: 1,
                    height: 42,
                    cursor: 'pointer',
                    justifyContent: 'center',
                    borderColor: payMethod === 'token' ? 'var(--accent)' : 'var(--line)',
                    background: payMethod === 'token' ? 'var(--accent)' : 'var(--bg-1)',
                    color: payMethod === 'token' ? 'var(--accent-ink)' : 'var(--ink-1)',
                  }}
                >
                  $HOODLE
                  <span
                    style={{
                      marginLeft: 6,
                      fontSize: 9,
                      padding: '1px 6px',
                      borderRadius: 99,
                      border: `1px solid ${payMethod === 'token' ? 'rgba(0,0,0,0.35)' : 'var(--accent)'}`,
                      color: payMethod === 'token' ? 'var(--accent-ink)' : 'var(--accent)',
                    }}
                  >
                    −25%
                  </span>
                </button>
              </div>
            </>
          )}

          <div className="divider" style={{ margin: '18px 0' }} />

          <Row k="Network" v={hasRegistry ? 'Robinhood Chain' : chain?.name ?? 'Robinhood Chain'} />
          {payMethod === 'token' && hasPaymaster ? (
            <>
              <Row
                k="You pay"
                v={label.trim() ? `${tokenAmountLabel} $HOODLE` : '—'}
                accent
              />
              <Row
                k="ETH sticker"
                v={label.trim() ? `${price} ETH` : '—'}
                strike
                small
              />
              <Row k="Discount" v="−25% · staker rate" small />
            </>
          ) : (
            <Row k="Registration fee" v={label.trim() ? `${price} ETH` : '—'} accent />
          )}
          <Row k="Tier" v={avail ? `${avail.tier}${avail.permanent ? ' · permanent' : ''}` : '—'} />
          <Row k="Expiry" v={avail?.permanent ? 'Never (premium)' : '1 year · renewable'} />
          <Row k="Token standard" v="ERC-721 · tokenId = uint256(node)" small />

          <button
            onClick={submit}
            disabled={isConnected && !canSubmit}
            data-hot
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 20, opacity: isConnected && !label.trim() ? 0.5 : 1 }}
          >
            {submitting
              ? 'Confirming…'
              : !isConnected
                ? 'Connect wallet to register'
                : !label.trim()
                  ? 'Enter a name'
                  : payMethod === 'token' && hasPaymaster
                    ? `Register for ${tokenAmountLabel} $HOODLE`
                    : `Register for ${price} ETH`}
          </button>

          {isConnected && (
            <div className="mono" style={{ fontSize: 11, color: 'var(--ink-2)', marginTop: 10, textAlign: 'center' }}>
              owner · {short(address ?? '', 6, 4)}
            </div>
          )}
          {error && (
            <div className="mono" style={{ fontSize: 12, color: 'var(--err)', marginTop: 10, textAlign: 'center' }}>
              {error}
            </div>
          )}
        </div>

        <p style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 12, lineHeight: 1.5, textAlign: 'center' }}>
          {payMethod === 'token' && hasPaymaster
            ? 'Pay in $HOODLE at −25% via the paymaster: it fronts the ETH fee to the registry and sends you the name NFT. Two signatures — approve, then register.'
            : hasRegistry
              ? 'Real on-chain registration — you sign in your wallet. Fees split 40% treasury · 30% stakers · 25% buyback & burn · 5% category owner.'
              : 'HoodleRegistry deploys to Robinhood Chain when its public RPC ships; until then names persist in the demo registry, bound to your connected address.'}
        </p>
      </div>

      <style>{`@media (max-width: 820px){ .reg-grid{ grid-template-columns:1fr !important; } }`}</style>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
        <span className="eyebrow">{label}</span>
        {hint && <span className="mono" style={{ fontSize: 11, color: 'var(--ink-3)' }}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Row({ k, v, accent, small, strike }: { k: string; v: string; accent?: boolean; small?: boolean; strike?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: small ? '4px 0' : '6px 0', gap: 10 }}>
      <span style={{ fontSize: small ? 12 : 13, color: 'var(--ink-2)', whiteSpace: 'nowrap' }}>{k}</span>
      <span className="mono tnum" style={{ fontSize: small ? 11 : 14, color: accent ? 'var(--accent-bright)' : 'var(--ink-0)', textAlign: 'right', textDecoration: strike ? 'line-through' : undefined, opacity: strike ? 0.6 : 1 }}>{v}</span>
    </div>
  );
}

function SuccessCard({
  res,
  onReset,
}: {
  res: Done;
  onReset: () => void;
}) {
  return (
    <div className="panel" style={{ maxWidth: 560, margin: '0 auto', padding: 'clamp(28px,5vw,48px)', textAlign: 'center', background: 'radial-gradient(120% 140% at 50% 0%, rgba(76,184,205,0.12), transparent 60%), var(--color-bg-1)' }}>
      <div className="pulse-ring" style={{ width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center', margin: '0 auto', background: 'var(--bg-2)', border: '1px solid var(--accent-dim)', color: 'var(--accent-bright)', fontSize: 28 }}>
        ✓
      </div>
      <h2 style={{ fontSize: 28, marginTop: 22 }}>
        {res.demo ? 'Name claimed.' : 'Registered on-chain.'}
      </h2>
      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
        <Handle name={res.name} size={22} />
      </div>
      <p style={{ color: 'var(--ink-2)', marginTop: 14, fontSize: 13.5 }}>
        Registry node <span className="mono" style={{ color: 'var(--ink-1)' }}>{short(res.node, 10, 6)}</span>
        {res.demo
          ? ' recorded in the Hoodle NS demo registry — resolvable now via the API.'
          : ' minted as an ERC-721 name — owned by your wallet, resolvable now.'}
      </p>
      {res.paidToken && (
        <p className="mono" style={{ color: 'var(--accent)', marginTop: 8, fontSize: 12.5 }}>
          paid {res.paidToken} $HOODLE · 25% off the ETH price
        </p>
      )}
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 26, flexWrap: 'wrap' }}>
        {res.txHash && (
          <a href={explorerTx(res.txHash, res.explorer)} target="_blank" rel="noopener noreferrer" className="btn btn-primary" data-hot>View transaction ↗</a>
        )}
        <a href={`/agent/${res.name}`} className={res.txHash ? 'btn btn-ghost' : 'btn btn-primary'} data-hot>View AgentCard →</a>
        <a href="/explore" className="btn btn-ghost" data-hot>Browse the registry</a>
        <button onClick={onReset} className="btn btn-ghost" data-hot>Register another</button>
      </div>
    </div>
  );
}
