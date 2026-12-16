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
    const [item, setItem] = useState('');
    const [busy, setBusy] = useState(false);
    const [res, setRes] = useState<{ st: AnyState; addr: Address; nft: Address; own: boolean; rec: ItemRecord | null; here: boolean } | null>(null);
    const [err, setErr] = useState('');
    const tA = parse(trade), toA = parse(to), iA = item.trim() ? parse(item) : null;
    const check = async () => {
        setErr(''); setRes(null);
        if (!tA) return setErr('Enter the trade contract address.');
        if (item.trim() && !iA) return setErr('The item address is not valid. Leave it empty for the trade\'s own item.');
        setBusy(true);
        try {
            const st = await readVerified(tA);
            if (!st) return setErr('This is not a genuine Twinseal trade contract.');
            const nft = iA ?? st.s.cfg.nft;
            const [rec, nd] = await Promise.all([readItemRecord(st, tA), nftData(nft)]);
            setRes({ st, addr: tA, nft, own: nft.equals(st.s.cfg.nft), rec, here: !!nd && nd.owner.equals(tA) });
        } catch { setErr("Couldn't read the trade just now. Try again in a minute."); } finally { setBusy(false); }
    };
    // Any other item was never part of the trade: the contract lets the owner return it at any time.
    const refusal = res && res.rec ? (res.own ? rescueRefusal(res.st, res.rec, res.here) : res.here ? null : 'The item is not in this trade contract.') : null;
    const ready = !!res && !!res.rec && !refusal && !!toA;
    return (
        <>
            <h3>5. Return a stuck item (rescue)</h3>
            <p className="muted small">Only for an item that sits in a trade contract with nobody on record: sent there without a notice,
                or sent back after its trade finished. Before sending it anywhere, get proof from the person asking: the transfer
                that put it there, from their wallet, on Tonviewer. The order goes through the registry, which logs it on-chain.</p>
            <input placeholder="Trade contract address" value={trade} onChange={(e) => { setTrade(e.target.value); setRes(null); }} />
            <input placeholder="Item address (leave empty for the trade's own item)" value={item} onChange={(e) => { setItem(e.target.value); setRes(null); }} />
            <button className="ghost" disabled={busy || !tA} onClick={check}>{busy ? 'Checking…' : 'Check this trade'}</button>
            {err && <div className="warnc small">{err}</div>}
            {res && <div className="card small stack">
                <div>{res.st.kind === 'sale' ? 'Listing' : res.st.kind === 'offer' ? 'Offer' : 'Private deal'} · {res.own ? 'its own item' : 'another item (not part of this trade)'} <code className="addr">{res.nft.toString()}</code></div>
                <a href={`${EXPLORER}/${res.nft.toString()}`} target="_blank" rel="noreferrer">See the item's history on Tonviewer</a>
                {!res.rec ? <div className="warnc">This trade is on the older contract version. Its rescue rules differ: ask Claude to prepare this one by hand.</div>
                    : refusal ? <div className="warnc">The trade would refuse a rescue: {refusal}</div>
                    : <div className="note">The trade would accept a rescue of this item.</div>}
            </div>}
            {res && res.rec && !refusal && <>
                <input placeholder="Send the item to (wallet address)" value={to} onChange={(e) => setTo(e.target.value)} />
                {to && !toA && <div className="warnc small">That is not a valid address.</div>}
                <button disabled={!canAct || !ready} onClick={() => ready && act(txRescueStray(res.st.s.registry, res.addr, res.nft, toA!))}>
                    Prepare: send the item to {toA ? toA.toString().slice(0, 8) + '…' : '…'}</button>
            </>}
        </>
    );
}
