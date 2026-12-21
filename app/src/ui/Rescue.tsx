import { useEffect, useRef, useState } from 'react';
import { Address } from '@ton/core';
import { EXPLORER } from '../config';
import { AnyState, ItemRecord, TxMessage, destinationContractRefusal, itemSender, nftData, readItemRecord, readVerified, rescueRefusal, rescueTargetRefusal, txRescueStray } from '../chain';

const parse = (t: string) => { try { return Address.parse(t.trim()); } catch { return null; } };

// sentBy: who put the item into the trade, read from the item's own transfers (null = none found, 'unknown' = read failed).
type Checked = { st: AnyState; addr: Address; nft: Address; own: boolean; rec: ItemRecord | null; here: boolean; sentBy: Address | null | 'unknown' };

/** Reads the trade and the item now. null = not a genuine Twinseal trade. */
async function readNow(tA: Address, iA: Address | null): Promise<Checked | null> {
    const st = await readVerified(tA);
    if (!st) return null;
    const nft = iA ?? st.s.cfg.nft;
    const [rec, nd, sentBy] = await Promise.all([readItemRecord(st, tA), nftData(nft), itemSender(nft, tA).catch((): 'unknown' => 'unknown')]);
    return { st, addr: tA, nft, own: nft.equals(st.s.cfg.nft), rec, here: !!nd && nd.owner.equals(tA), sentBy };
}

/** Why the trade would refuse right now, or null if it would accept. */
function refusalOf(res: Checked): string | null {
    if (!res.rec) return null;
    // Any other item was never part of the trade: the contract lets the owner return it at any time.
    return res.own ? rescueRefusal(res.st, res.rec, res.here) : res.here ? null : 'The item is not in this trade contract.';
}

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
    const [confirm, setConfirm] = useState('');
    const [middle, setMiddle] = useState('');
    // Sending somewhere other than the wallet that put the item there needs a separate, explicit tick.
    const [elsewhere, setElsewhere] = useState(false);
    const [busy, setBusy] = useState(false);
    const [res, setRes] = useState<Checked | null>(null);
    const [err, setErr] = useState('');
    // Each check has a number: an answer for an earlier input never lands after the input changed (8-AI review of item 78).
    const seq = useRef(0);
    const tA = parse(trade), toA = parse(to), iA = item.trim() ? parse(item) : null;
    const reset = () => { seq.current++; setBusy(false); setRes(null); setErr(''); setTo(''); setConfirm(''); setMiddle(''); setElsewhere(false); };
    const check = async () => {
        const n = ++seq.current;
        setErr(''); setRes(null);
        if (!tA) return setErr('Enter the trade contract address.');
        if (item.trim() && !iA) return setErr('The item address is not valid. Leave it empty for the trade\'s own item.');
        setBusy(true);
        try {
            const r = await readNow(tA, iA);
            if (n !== seq.current) return;
            if (!r) return setErr('This is not a genuine Twinseal trade contract.');
            setRes(r);
        } catch { if (n === seq.current) setErr("Couldn't read the trade just now. Try again in a minute."); } finally { if (n === seq.current) setBusy(false); }
    };
    const refusal = res ? refusalOf(res) : null;
    const target = res && toA ? rescueTargetRefusal(res.st.s.registry, res.addr, res.nft, toA) : null;
    const full = toA ? toA.toString() : '';
    // The same address as wallets and Tonviewer often show it (non-bounceable form): its ending differs.
    const plain = toA ? toA.toString({ bounceable: false }) : '';
    // Characters 5-10 and the last 6 of the destination, typed by hand from the proof (either form): a wrong,
    // swapped or look-alike address is caught before signing. The first 4 are nearly the same for every address,
    // and 5-10 sit inside the hash, so a ground look-alike would need about 72 matching bits (8-AI review, 21 Dec 2026).
    const typed = confirm.trim();
    const typedMid = middle.trim();
    // What the destination is on chain, checked as soon as it is typed (prepare checks it again): one of our
    // registries or trade contracts is refused before the button is offered (8-AI review of item 78, round 2).
    const [dest, setDest] = useState<{ to: string; bad: string | null } | null>(null);
    useEffect(() => {
        if (!full) return;
        let live = true;
        destinationContractRefusal(Address.parse(full)).then((bad) => { if (live) setDest({ to: full, bad }); },
            () => { if (live) setDest({ to: full, bad: null }); }); // unknown: prepare checks again, fail-closed
        return () => { live = false; };
    }, [full]);
    // The button waits until this early check has answered for the address now on screen (round 3).
    const destDone = !!dest && dest.to === full;
    const destBad = destDone ? dest.bad : null;
    const confirmed = !!full && typed.length === 6 && (typed === full.slice(-6) || typed === plain.slice(-6))
        && typedMid.length === 6 && (typedMid === full.slice(4, 10) || typedMid === plain.slice(4, 10));
    // The destination is the wallet that put the item there, or the owner ticked that the proof says otherwise.
    const sameAsSender = !!res && !!toA && res.sentBy instanceof Address && res.sentBy.equals(toA);
    const destinationOk = sameAsSender || elsewhere;
    const ready = !!res && !!res.rec && !refusal && !!toA && !target && destDone && !destBad && confirmed && destinationOk;
    const prepare = async () => {
        if (!res || !toA || !ready) return;
        const n = ++seq.current;
        setBusy(true); setErr('');
        try {
            // Read again right before preparing: a multisig order takes time, and the trade may have changed since the check.
            const again = await readNow(res.addr, res.own ? null : res.nft);
            if (n !== seq.current) return;
            if (!again || !again.rec) return setErr('The trade could not be confirmed again. Check it once more.');
            const why = refusalOf(again);
            setRes(again);
            if (why) return setErr(`The trade changed since the check and would now refuse: ${why}`);
            // The sender check too, on the fresh read: an unticked order goes only to the wallet that put the item there.
            if (!elsewhere && !(again.sentBy instanceof Address && again.sentBy.equals(toA))) return setErr('The wallet that sent the item into the trade could not be confirmed again as this address. Check once more.');
            // The destination too, against the fresh read, and what it is on chain (8-AI review of item 78, round 1).
            const bad = rescueTargetRefusal(again.st.s.registry, again.addr, again.nft, toA) ?? await destinationContractRefusal(toA);
            if (n !== seq.current) return;
            if (bad) return setErr(bad);
            act(txRescueStray(again.st.s.registry, again.addr, again.nft, toA));
            // The same order is not offered twice by accident: preparing again needs the check typed again.
            setConfirm(''); setMiddle(''); setElsewhere(false);
        } catch (e) { if (n === seq.current) setErr(e instanceof Error && e.message ? e.message : "Couldn't read the trade just now. Try again in a minute."); }
        finally { if (n === seq.current) setBusy(false); }
    };
    const kind = res ? (res.st.kind === 'sale' ? 'Listing' : res.st.kind === 'offer' ? 'Offer' : 'Private deal') : '';
    return (
        <>
            <h3>5. Return a stuck item (rescue)</h3>
            <p className="muted small">Only for an item that sits in a trade contract with nobody on record: sent there without a notice,
                or sent back after its trade finished. Before sending it anywhere, get proof from the person asking: the transfer
                that put it there, from their wallet, on Tonviewer. The order goes through the registry, which logs it on-chain.</p>
            <input placeholder="Trade contract address" value={trade} disabled={busy && !!res} onChange={(e) => { setTrade(e.target.value); reset(); }} />
            <input placeholder="Item address (leave empty for the trade's own item)" value={item} disabled={busy && !!res} onChange={(e) => { setItem(e.target.value); reset(); }} />
            <button className="ghost" disabled={busy || !tA} onClick={check}>{busy ? 'Checking…' : 'Check this trade'}</button>
            {err && <div className="warnc small">{err}</div>}
            {res && <div className="card small stack">
                <div>{kind} · {res.own ? 'its own item' : 'another item (not part of this trade)'} <code className="addr">{res.nft.toString()}</code></div>
                <div className="muted">{res.st.kind === 'offer' ? 'Buyer' : 'Seller'}: <code className="addr">{(res.st.kind === 'offer' ? res.st.s.cfg.buyer : res.st.s.cfg.seller).toString()}</code>
                    {res.st.kind === 'deal' && <> · Buyer: <code className="addr">{res.st.s.cfg.buyer.toString()}</code></>}
                    {' '}· {res.st.s.closed ? 'finished' : 'open'}</div>
                <a href={`${EXPLORER}/${res.nft.toString()}`} target="_blank" rel="noreferrer">See who sent the item, on Tonviewer</a>
                <div>Proven previous owner (the wallet that sent this item into the trade): {res.sentBy instanceof Address
                    ? <code className="addr">{res.sentBy.toString()}</code>
                    : res.sentBy === 'unknown' ? <span className="warnc">couldn't read the item's transfers just now</span>
                    : <span className="warnc">no transfer into this trade found in the item's last 500 transactions</span>}</div>
                {!res.rec ? <div className="warnc">This page can't prepare a rescue for a trade on the older contract version. Nothing can be sent from this page for it.</div>
                    : refusal ? <div className="warnc">The trade would refuse a rescue: {refusal}</div>
                    : <div className="note">The trade would accept a rescue of this item.</div>}
                {res.rec && !refusal && res.own && res.st.kind === 'sale' && !res.st.s.closed
                    && <div className="warnc">This also closes the listing and refunds its GRAM to the lister (who may not own this item).</div>}
            </div>}
            {res && res.rec && !refusal && <>
                <input placeholder="Send the item to (wallet address)" value={to} disabled={busy} onChange={(e) => { setTo(e.target.value); setConfirm(''); setMiddle(''); setElsewhere(false); }} />
                {to && !toA && <div className="warnc small">That is not a valid address.</div>}
                {(target ?? destBad) && <div className="warnc small">{target ?? destBad}</div>}
                {toA && !target && !destBad && <>
                    <div className="small">The item will go to: <code className="addr">{full}</code></div>
                    <div className="muted small">Same address as wallets often show it: <code className="addr">{plain}</code></div>
                    {sameAsSender ? <div className="note small">This is the wallet that sent the item into the trade.</div>
                        : <div className="warnc small">This is NOT the wallet that sent the item into the trade{res.sentBy instanceof Address ? '' : ' (that wallet could not be found)'}.
                            <label className="row small" style={{ justifyContent: 'flex-start' }}><input type="checkbox" style={{ width: 'auto' }} checked={elsewhere} disabled={busy} onChange={(e) => setElsewhere(e.target.checked)} />The proof shows the item belongs to this address anyway</label></div>}
                    <div className="muted small">To confirm, type characters 5 to 10 and the last 6 characters of that address, copied from the proof:</div>
                    <input placeholder="Characters 5 to 10" maxLength={6} value={middle} disabled={busy} onChange={(e) => setMiddle(e.target.value)} />
                    <input placeholder="Last 6 characters" maxLength={6} value={confirm} disabled={busy} onChange={(e) => setConfirm(e.target.value)} />
                </>}
                <button disabled={!canAct || !ready || busy} onClick={prepare}>{busy ? 'Checking again…' : 'Check again and prepare the rescue order'}</button>
            </>}
        </>
    );
}
