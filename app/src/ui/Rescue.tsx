import { useState } from 'react';
import { Address } from '@ton/core';
import { EXPLORER } from '../config';
import { AnyState, ItemRecord, TxMessage, nftData, readItemRecord, readVerified, rescueRefusal, txRescueStray } from '../chain';

const parse = (t: string) => { try { return Address.parse(t.trim()); } catch { return null; } };

/**
 * Owner page: return an item that is stuck in a trade contract with nobody on record (it was sent there
 * without a notice, or sent back after its trade finished). Only the registry's owner can do this, and only
 * as a 2-of-3 multisig order. The page checks the trade first with the same rules the contract uses; the
 * contract checks them again and refuses otherwise. Every request is logged on-chain by the registry.
 */
export function RescueSection({ act, canAct }: { act: (m: TxMessage) => void; canAct: boolean }) {
    const [trade, setTrade] = useState('');
    const [to, setTo] = useState('');
    const [busy, setBusy] = useState(false);
    const [res, setRes] = useState<{ st: AnyState; addr: Address; rec: ItemRecord | null; here: boolean } | null>(null);
    const [err, setErr] = useState('');
    const tA = parse(trade), toA = parse(to);
    const check = async () => {
        setErr(''); setRes(null);
        if (!tA) return setErr('Enter the trade contract address.');
        setBusy(true);
        try {
            const st = await readVerified(tA);
            if (!st) return setErr('This is not a genuine Twinseal trade contract.');
            const [rec, nd] = await Promise.all([readItemRecord(st, tA), nftData(st.s.cfg.nft)]);
            setRes({ st, addr: tA, rec, here: !!nd && nd.owner.equals(tA) });
        } catch { setErr("Couldn't read the trade just now. Try again in a minute."); } finally { setBusy(false); }
    };
    const refusal = res && res.rec ? rescueRefusal(res.st, res.rec, res.here) : null;
    const ready = !!res && !!res.rec && !refusal && !!toA;
    return (
        <>
            <h3>5. Return a stuck item (rescue)</h3>
            <p className="muted small">Only for an item that sits in a trade contract with nobody on record: sent there without a notice,
                or sent back after its trade finished. Before sending it anywhere, get proof from the person asking: the transfer
                that put it there, from their wallet, on Tonviewer. The order goes through the registry, which logs it on-chain.</p>
            <input placeholder="Trade contract address" value={trade} onChange={(e) => { setTrade(e.target.value); setRes(null); }} />
            <button className="ghost" disabled={busy || !tA} onClick={check}>{busy ? 'Checking…' : 'Check this trade'}</button>
            {err && <div className="warnc small">{err}</div>}
            {res && <div className="card small stack">
                <div>{res.st.kind === 'sale' ? 'Listing' : res.st.kind === 'offer' ? 'Offer' : 'Private deal'} · item <code className="addr">{res.st.s.cfg.nft.toString()}</code></div>
                <a href={`${EXPLORER}/${res.st.s.cfg.nft.toString()}`} target="_blank" rel="noreferrer">See the item's history on Tonviewer</a>
                {!res.rec ? <div className="warnc">This trade is on the older contract version. Its rescue rules differ: ask Claude to prepare this one by hand.</div>
                    : refusal ? <div className="warnc">The trade would refuse a rescue: {refusal}</div>
                    : <div className="note">The trade would accept a rescue of this item.</div>}
            </div>}
            {res && res.rec && !refusal && <>
                <input placeholder="Send the item to (wallet address)" value={to} onChange={(e) => setTo(e.target.value)} />
                {to && !toA && <div className="warnc small">That is not a valid address.</div>}
                <button disabled={!canAct || !ready} onClick={() => ready && act(txRescueStray(res.st.s.registry, res.addr, res.st.s.cfg.nft, toA!))}>
                    Prepare: send the item to {toA ? toA.toString().slice(0, 8) + '…' : '…'}</button>
            </>}
        </>
    );
}
