'use client';

import { useState } from 'react';
import { useAppKit, useAppKitAccount } from '@reown/appkit/react';
import { useAccount, useReadContract, useSendTransaction, useWriteContract } from 'wagmi';
import { waitForTransactionReceipt } from '@wagmi/core';
import { parseEther, parseUnits, formatUnits } from 'viem';
import { robinhoodChain, wagmiConfig } from '@/config';
import {
  ERC20_ABI,
  HOODLE_TOKEN_ADDRESS,
  TREASURY,
  explorerTx,
  hasToken,
} from '@/lib/evm';
import { short } from '@/lib/format';

const ETH_PRESETS = [0.002, 0.01, 0.04, 0.2];
const HOODLE_PRESETS = [100, 1000, 10000, 100000];

type State = 'idle' | 'paying' | 'done' | 'error';
type Method = 'eth' | 'hoodle';

export default function PayWithEth() {
  const { open } = useAppKit();
  const { address, isConnected } = useAppKitAccount();
  const { chain } = useAccount();
  const { sendTransactionAsync } = useSendTransaction();
  const { writeContractAsync } = useWriteContract();

  const [method, setMethod] = useState<Method>('eth');
  const [amount, setAmount] = useState(0.01);
  const [state, setState] = useState<State>('idle');
  const [hash, setHash] = useState('');
  const [err, setErr] = useState('');

  const isEth = method === 'eth';
  const presets = isEth ? ETH_PRESETS : HOODLE_PRESETS;
  const unit = isEth ? 'ETH' : '$HOODLE';

  const { data: rawBal } = useReadContract({
    address: hasToken ? (HOODLE_TOKEN_ADDRESS as `0x${string}`) : undefined,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address as `0x${string}`] : undefined,
    query: { enabled: !isEth && hasToken && !!address },
  });
  const bal = rawBal !== undefined ? Number(formatUnits(rawBal as bigint, 18)) : null;

  const switchMethod = (m: Method) => {
    if (m === method) return;
    setMethod(m);
    setAmount(m === 'eth' ? 0.01 : 1000);
    setState('idle');
    setErr('');
    setHash('');
  };

  const pay = async () => {
    setErr('');
    if (!isConnected || !address) {
      open({ view: 'Connect' });
      return;
    }
    if (!(amount > 0)) {
      setErr('Enter an amount greater than 0.');
      return;
    }
    try {
      setState('paying');
      let tx: `0x${string}`;
      if (isEth) {
        tx = await sendTransactionAsync({
          to: TREASURY,
          value: parseEther(String(amount)),
        });
      } else {
        if (!hasToken) throw new Error('$HOODLE token address not configured yet (TGE upcoming).');
        tx = await writeContractAsync({
          address: HOODLE_TOKEN_ADDRESS as `0x${string}`,
          abi: ERC20_ABI,
          functionName: 'transfer',
          args: [TREASURY, parseUnits(String(amount), 18)],
          // $HOODLE lives on Robinhood Chain — switch network if needed
          ...(robinhoodChain ? { chainId: robinhoodChain.id } : {}),
        });
      }
      await waitForTransactionReceipt(wagmiConfig, { hash: tx });
      setHash(tx);
      setState('done');
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : String(e);
      setErr(/reject|denied|cancel/i.test(m) ? 'Cancelled in wallet.' : m.slice(0, 160));
      setState('error');
    }
  };

  const explorerBase = chain?.blockExplorers?.default?.url;

  if (state === 'done') {
    return (
      <div className="panel" style={{ padding: 'clamp(24px,4vw,40px)', textAlign: 'center', maxWidth: 520, margin: '0 auto' }}>
        <div style={{ color: 'var(--green)', fontSize: 30 }}>✓</div>
        <h3 style={{ fontSize: 22, marginTop: 10 }}>Payment sent</h3>
        <p style={{ color: 'var(--ink-2)', marginTop: 8, fontSize: 14 }}>
          {amount} {unit} transferred on {chain?.name ?? 'the connected network'}.
        </p>
        <a href={explorerTx(hash, explorerBase)} target="_blank" rel="noopener noreferrer" data-hot className="mono" style={{ display: 'inline-block', marginTop: 14, fontSize: 12.5, color: 'var(--accent)', borderBottom: '1px solid var(--accent-deep)' }}>
          view receipt on explorer ↗
        </a>
        <div style={{ marginTop: 20 }}>
          <button className="btn btn-ghost" data-hot onClick={() => { setState('idle'); setHash(''); }}>
            Make another payment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="panel" style={{ padding: 'clamp(24px,4vw,40px)', maxWidth: 520, margin: '0 auto' }}>
      <div className="eyebrow">Payment method</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button
          type="button"
          data-hot
          onClick={() => switchMethod('eth')}
          className="chip mono"
          style={{
            height: 42,
            padding: '0 16px',
            cursor: 'pointer',
            borderColor: isEth ? 'var(--accent)' : 'var(--line)',
            background: isEth ? 'var(--accent)' : 'var(--bg-1)',
            color: isEth ? 'var(--accent-ink)' : 'var(--ink-1)',
          }}
        >
          Ξ ETH
        </button>
        <button
          type="button"
          data-hot
          onClick={() => switchMethod('hoodle')}
          className="chip mono"
          style={{
            height: 42,
            padding: '0 14px',
            cursor: 'pointer',
            borderColor: !isEth ? 'var(--accent)' : 'var(--line)',
            background: !isEth ? 'var(--accent)' : 'var(--bg-1)',
            color: !isEth ? 'var(--accent-ink)' : 'var(--ink-1)',
          }}
        >
          $HOODLE
          <span style={{ marginLeft: 6, fontSize: 9, letterSpacing: '0.06em', padding: '1px 6px', borderRadius: 99, border: `1px solid ${!isEth ? 'rgba(0,0,0,0.35)' : 'var(--line-bright)'}`, color: !isEth ? 'var(--accent-ink)' : 'var(--ink-2)' }}>
            {hasToken ? 'ERC-20' : 'TGE SOON'}
          </span>
        </button>
      </div>

      <h3 style={{ fontSize: 'clamp(22px,3vw,28px)', marginTop: 22 }}>Amount</h3>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
        {presets.map((p) => (
          <button
            key={p}
            data-hot
            onClick={() => setAmount(p)}
            className="chip mono"
            style={{
              cursor: 'pointer',
              height: 38,
              padding: '0 14px',
              borderColor: amount === p ? 'var(--accent)' : 'var(--line)',
              background: amount === p ? 'var(--accent)' : 'var(--bg-1)',
              color: amount === p ? 'var(--accent-ink)' : 'var(--ink-1)',
            }}
          >
            {isEth ? `${p} ETH` : p.toLocaleString()}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, border: '1px solid var(--line)', background: 'var(--bg-1)', borderRadius: 12, padding: '12px 14px' }}>
        <input
          type="number"
          min={0}
          step={isEth ? 0.001 : 1}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="mono"
          style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--ink-0)', fontSize: 20 }}
        />
        <span className="mono" style={{ color: 'var(--ink-2)', fontSize: 14 }}>{unit}</span>
      </div>

      {!isEth && isConnected && hasToken && (
        <div className="mono" style={{ marginTop: 10, fontSize: 11.5, color: 'var(--ink-2)' }}>
          your balance: {bal === null ? '…' : bal.toLocaleString()} $HOODLE
        </div>
      )}

      <button
        onClick={pay}
        data-hot
        disabled={state === 'paying' || (!isEth && !hasToken)}
        className="btn btn-primary"
        style={{ width: '100%', marginTop: 18, height: 50, opacity: state === 'paying' ? 0.7 : 1 }}
      >
        {state === 'paying'
          ? 'Confirm in wallet…'
          : !isEth && !hasToken
            ? '$HOODLE TGE upcoming'
            : isConnected
              ? `Pay ${amount || 0} ${unit}`
              : 'Connect wallet to pay'}
      </button>

      {err && (
        <div className="mono" style={{ marginTop: 12, fontSize: 12.5, color: 'var(--err)' }}>{err}</div>
      )}

      <div className="mono" style={{ marginTop: 16, fontSize: 11, color: 'var(--ink-3)', lineHeight: 1.6 }}>
        {isEth ? (
          <>Real on-chain ETH transfer — you sign in your wallet, receipt lands on the
            connected network&apos;s explorer. Sends to protocol treasury{' '}
            <span style={{ color: 'var(--ink-2)' }}>{short(TREASURY, 6, 4)}</span></>
        ) : hasToken ? (
          <>Real ERC-20 transfer of <span style={{ color: 'var(--ink-2)' }}>$HOODLE</span> to the
            treasury — receipt on the connected network&apos;s explorer.</>
        ) : (
          <>The <span style={{ color: 'var(--ink-2)' }}>$HOODLE</span> ERC-20 launches with the
            Robinhood Chain deployment (contract ready in <span style={{ color: 'var(--ink-2)' }}>onchain/</span>).
            Set NEXT_PUBLIC_HOODLE_TOKEN to enable this tab.</>
        )}
        {isConnected && address ? <> · from {short(address, 6, 4)}</> : null}
      </div>
    </div>
  );
}
