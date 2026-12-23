import { useEffect, useMemo, useRef, useState } from 'react';
import { Address, fromNano, toNano } from '@ton/core';
import { useTonConnectUI } from '@tonconnect/ui-react';
import { CHAIN_ID, GAS, NETWORK, REGISTRY, TEST_COPY, TEST_COPY_TEXT } from '../config';
import { BulkRefusal, OwnedNft, TxMessage, bulkCreateMsgs, bulkLockMsgs, checkDelivery, client, isOlderVersion, ownedNfts, parsePrice, telemintTopUpEstimate, ton } from '../chain';
import { BATCH_MAX, Plan, Row, RowState, SaleLike, approvals, batchSize, decodePlan, encodePlan, isHeld, matchList, nextBatch, parseBulkText, rowState } from '../bulkList';
import { isUsernameOrNumberCollection } from '../telegramItems';
import { classifySendError } from '../errors';
import { haptic } from '../tg';
import { Item, Monogram, nameOf } from './common';

/** List many usernames or numbers at once (item 87): choose items and prices, see the cost, then approve in batches.
 *  Where each item stands is always read from the chain; the saved plan only remembers the list and what the wallet
 *  was just asked, so closing the app (or switching to the wallet app) loses nothing and nothing is sent twice. */

const KEY = `twinseal.bulk.${NETWORK}`;
const HOLD = 330;   // the wallet's deadline (300 s) plus a margin
const now = () => Math.floor(Date.now() / 1000);
/** Two decimals, for estimates only: exact amounts are shown in full on the sheet before signing. */
const about = (v: bigint) => (Number(v) / 1e9).toFixed(2);
const clean = (name: string) => name.replace(/ \(unverified\)$/, '');
const load = (me: string) => { try { return decodePlan(localStorage.getItem(KEY), me); } catch { return null; } };
const save = (p: Plan | null) => { try { if (p) localStorage.setItem(KEY, encodePlan(p)); else localStorage.removeItem(KEY); } catch { /* storage unavailable: the plan lives as long as this screen */ } };

type Sheet = { phase: 'create' | 'lock'; rows: Row[]; msgs: TxMessage[] };
type Note = { tone: 'st-blue' | 'st-green' | 'st-amber' | 'st-grey'; title: string; text: string };

export function BulkSell({ me, items, ready, names, finish, reload, onBack, onMyTrades }: {
    me: string; items: Item[]; ready: boolean; names: Map<string, string>; finish?: boolean; reload: () => void; onBack: () => void; onMyTrades: () => void;
}) {
    const [plan, setPlanState] = useState<Plan | null>(() => (me ? load(me) : null));
    const setPlan = (p: Plan | null) => { setPlanState(p); save(p); };
    const sales: SaleLike[] = useMemo(() => items.flatMap((i) => i.st.kind !== 'sale' ? [] : [{ address: i.c.address, seller: i.st.s.cfg.seller, nft: i.st.s.cfg.nft, price: i.st.s.price,
        active: i.st.s.active, closed: i.st.s.closed, current: !isOlderVersion(i.st) }]), [items]);
    // "Finish them together": this wallet's half-done listings join the list, each at the price on its listing.
    useEffect(() => {
        if (!finish || !ready || !me) return;
        const meA = Address.parse(me);
        // The names come a moment later than the listings: wait for them, so no sign sheet ever says "Unnamed item".
        const have = new Set((plan?.rows ?? []).map((r) => r.nft));
        const add: Row[] = items.flatMap((i) => i.st.kind === 'sale' && !i.st.s.closed && !i.st.s.active && i.st.s.cfg.seller.equals(meA) && !isOlderVersion(i.st)
            && isUsernameOrNumberCollection(i.st.s.cfg.collection) && !have.has(i.st.s.cfg.nft.toString()) ? [{ nft: i.st.s.cfg.nft.toString(), name: clean(nameOf(names, i.st.s.cfg.nft)), price: i.st.s.price }] : [])
            .filter((r, k, all) => all.findIndex((x) => x.nft === r.nft) === k);
        if (add.length && add.every((r) => names.has(Address.parse(r.nft).toRawString()))) setPlan({ me, rows: [...(plan?.rows ?? []), ...add], holds: plan?.holds ?? {} });
    }, [finish, ready, me, names]);

    if (!me) return <div className="stack"><Bar onBack={onBack} /><p className="muted small">Connect your wallet to see your items.</p></div>;
    if (plan) return <Run key={me} plan={plan} setPlan={setPlan} me={me} sales={sales} ready={ready} reload={reload} onBack={onBack} onMyTrades={onMyTrades} />;
    if (finish) return <div className="stack"><Bar onBack={onBack} /><p className="muted small">Checking your listings… If this takes more than a minute, finish them one by one under My trades.</p><button className="ghost" onClick={onMyTrades}>Open My trades</button></div>;
    return <Choose me={me} sales={sales} ready={ready} onBack={onBack} onStart={(rows) => { setPlan({ me, rows, holds: {} }); window.scrollTo(0, 0); }} />;
}

const Bar = ({ onBack }: { onBack: () => void }) => <div className="bar"><button className="back" aria-label="Back" onClick={onBack}>‹</button>List many at once</div>;

// ---------- 1. choose items and prices, then the cost ----------
function Choose({ me, sales, ready, onBack, onStart }: { me: string; sales: SaleLike[]; ready: boolean; onBack: () => void; onStart: (rows: Row[]) => void }) {
    const [list, setList] = useState<OwnedNft[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [prices, setPrices] = useState<Record<string, string>>({});   // item address -> price text; a key means "chosen"
    const [all, setAll] = useState('');
    const [text, setText] = useState('');
    const [report, setReport] = useState<string[]>([]);
    const [review, setReview] = useState<Row[] | null>(null);
    const [q, setQ] = useState('');
    const meA = Address.parse(me);
    useEffect(() => {
        let live = true;
        setList(null); setFailed(false);
        const mine = (l: OwnedNft[]) => l.filter((n) => n.group.vetted && isUsernameOrNumberCollection(n.collection)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        ownedNfts(meA, 500, (first) => { if (live) setList(mine(first)); }).then((l) => { if (live) setList(mine(l)); }).catch(() => { if (live) setFailed(true); });
        return () => { live = false; };
    }, [me, attempt]);
    // An item that already has an open listing is never listed a second time.
    const taken = useMemo(() => new Set(sales.filter((s) => !s.closed && s.seller.equals(meA)).map((s) => s.nft.toString())), [sales, me]);
    const free = (list ?? []).filter((n) => !taken.has(n.address.toString()));
    const shown = free.filter((n) => clean(n.name).toLowerCase().includes(q.trim().toLowerCase().replace(/^[@+]/, '')));
    const chosen = free.filter((n) => prices[n.address.toString()] !== undefined);
    const wrong = chosen.filter((n) => typeof parsePrice(prices[n.address.toString()]) === 'string');

    if (review) return <Cost me={me} rows={review} onBack={() => setReview(null)} onStart={() => onStart(review)} />;

    const usePaste = () => {
        const { rows, bad } = parseBulkText(text);
        const m = matchList(rows, free.map((n) => ({ nft: n.address.toString(), name: clean(n.name) })));
        const out: string[] = [];
        const over = m.picks.filter((p) => typeof parsePrice(p.price) === 'string');
        const good = m.picks.filter((p) => !over.includes(p));
        setPrices({ ...prices, ...Object.fromEntries(good.map((p) => [p.nft, p.price])) });
        out.push(`${good.length} ${good.length === 1 ? 'item' : 'items'} chosen from your list.`);
        if (over.length) out.push(`Left out, price not allowed: ${over.map((p) => `${p.name} (${p.price})`).join(', ')}. ${parsePrice(over[0].price)}`);
        if (m.missing.length) out.push(`Left out, not in this wallet or already listed: ${m.missing.join(', ')}.`);
        if (m.conflicting.length) out.push(`Left out, two different prices: ${m.conflicting.join(', ')}.`);
        if (bad.length) out.push(`Couldn't read: ${bad.map((b) => `“${b.slice(0, 60)}”`).join(', ')}. Write one name and one price per line.`);
        setReport(out);
        if (good.length) setText('');
    };
    const toggle = (k: string) => { const p = { ...prices }; if (p[k] === undefined) p[k] = all; else delete p[k]; setPrices(p); };

    return (
        <div className="stack withcta">
            <Bar onBack={onBack} />
            <h1 className="h1">Which ones, and for how much?</h1>
            <div className="small muted2">For Telegram usernames and +888 numbers. Your wallet approves up to {BATCH_MAX} at a time, so this takes far fewer approvals than listing one by one.</div>
            <details className="card"><summary><span><b>Paste a list</b> <span className="small muted">· name and price, one per line</span></span></summary>
                <div className="stack bulkpaste">
                    <textarea aria-label="List of names and prices" rows={5} placeholder={'@firstname 100\n@secondname 250'} value={text} onChange={(e) => setText(e.target.value)} />
                    <button className="ghost" disabled={!text.trim() || !list || !ready} onClick={usePaste}>{list && ready ? 'Use this list' : 'Loading your items…'}</button>
                </div>
            </details>
            {report.length > 0 && <div className="note small stack tight" role="status">{report.map((r) => <div key={r}>{r}</div>)}</div>}
            {failed && <div className="stack"><p className="muted small">Couldn't load your items: the network data service is busy.</p><button className="ghost" onClick={() => setAttempt((a) => a + 1)}>Try again</button></div>}
            {!failed && (!list || !ready) && <p className="muted small">Loading your items…</p>}
            {list && ready && !free.length && <p className="muted small">{list.length ? 'Every username and number in this wallet already has a listing.' : 'This wallet holds no Telegram usernames or numbers.'}</p>}
            {list && ready && free.length > 0 && <>
                <div className="card stack tight">
                    <label className="field"><span className="lbl">Same price for all chosen items</span>
                        <span className="row"><input aria-label="Price for all chosen items, in GRAM" inputMode="decimal" placeholder="0.0" value={all} onChange={(e) => setAll(e.target.value)} /><span className="muted">GRAM</span>
                            <button className="ghost sm" disabled={!chosen.length || typeof parsePrice(all) === 'string'} onClick={() => setPrices(Object.fromEntries(chosen.map((n) => [n.address.toString(), all])))}>Set</button></span></label>
                </div>
                <div className="row"><input aria-label="Search your items" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
                    <button className="ghost sm" onClick={() => setPrices(chosen.length ? {} : Object.fromEntries(free.map((n) => [n.address.toString(), all])))}>{chosen.length ? 'Clear' : 'Choose all'}</button></div>
                {taken.size > 0 && list.length > free.length && <div className="small muted">{list.length - free.length} not shown: already listed. See My trades.</div>}
                <div className="plist">
                    {shown.map((n) => {
                        const k = n.address.toString(); const on = prices[k] !== undefined; const bad = on && typeof parsePrice(prices[k]) === 'string';
                        return (
                            <div key={k} className={'prow bulkrow' + (on ? ' on' : '')}>
                                <label className="grow"><input type="checkbox" checked={on} onChange={() => toggle(k)} /><span className="grow">{clean(n.name)}</span></label>
                                {on && <input className={bad ? 'badprice' : ''} aria-label={`Price of ${clean(n.name)} in GRAM`} aria-invalid={bad} inputMode="decimal" placeholder="Price" value={prices[k]} onChange={(e) => setPrices({ ...prices, [k]: e.target.value })} />}
                            </div>
                        );
                    })}
                </div>
            </>}
            <div className="cta">
                <button className="btn" disabled={!chosen.length || wrong.length > 0} onClick={() => { setReview(chosen.map((n) => ({ nft: n.address.toString(), name: clean(n.name), price: parsePrice(prices[n.address.toString()]) as bigint }))); window.scrollTo(0, 0); }}>
                    {!chosen.length ? 'Choose items' : wrong.length ? `Set a price for ${clean(wrong[0].name)}` : `See the cost for ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'}`}</button>
            </div>
        </div>
    );
}

function useBatch(): number {
    const [tc] = useTonConnectUI();
    return batchSize(tc.wallet?.device?.features as unknown[] | undefined);
}

function Cost({ me, rows, onBack, onStart }: { me: string; rows: Row[]; onBack: () => void; onStart: () => void }) {
    const size = useBatch();
    const [top, setTop] = useState<bigint | null | undefined>(undefined);
    const [bal, setBal] = useState<bigint | null>(null);
    useEffect(() => {
        let live = true;
        telemintTopUpEstimate(rows.map((r) => Address.parse(r.nft))).then((v) => { if (live) setTop(v); }).catch(() => { if (live) setTop(null); });
        client.getBalance(Address.parse(me)).then((b) => { if (live) setBal(b); }).catch(() => { /* shown again before each approval */ });
        return () => { live = false; };
    }, []);
    const n = BigInt(rows.length), each = approvals(rows.length, size);
    const setup = toNano(GAS.createSale) * n, move = toNano(GAS.nftIntoSale) * n;
    const total = setup + move + (top ?? 0n);
    const fees = toNano('0.02') * BigInt(each * 2);
    const need = total + fees;
    const short = bal !== null && bal < need;
    return (
        <div className="stack withcta">
            <Bar onBack={onBack} />
            <h1 className="h1">List {rows.length} {rows.length === 1 ? 'item' : 'items'}</h1>
            <div className="card table">
                {rows.map((r) => <div className="trow" key={r.nft}><b className="grow">{r.name}</b><span>{ton(r.price)} GRAM</span></div>)}
            </div>
            <div className="card table">
                <div className="trow"><span>Listing setup (unused part comes back when a listing closes)</span><span>{fromNano(setup)}</span></div>
                <div className="trow"><span>Gas to move the items (unused part refunded)</span><span>{fromNano(move)}</span></div>
                {top === undefined ? <div className="small muted">Checking Telegram's 1 GRAM rule…</div>
                    : top === null ? <div className="small warnc">Couldn't check Telegram's 1 GRAM rule right now. Any top-up is shown before you approve.</div>
                    : top > 0n && <div className="trow"><span>Telegram top-up (each username or number must hold 1 GRAM; it goes to the buyer with the item)</span><span className="right">≈&nbsp;{about(top)}</span></div>}
                <div className="trow total"><b>You send in total</b><b>≈ {about(total)} GRAM</b></div>
            </div>
            <div className="note small">About {each} {each === 1 ? 'approval' : 'approvals'} to create the listings, then about {each} to lock the items. {size === 1 ? 'Your wallet did not say it accepts several actions at once, so each one is approved separately.' : `Your wallet takes up to ${size} in one approval.`} You can stop at any time and carry on later.</div>
            <div className="small muted2">An item goes on sale when it is locked. The Twinseal fee is 0% during the beta.</div>
            {short && <div className="warnc small">Your wallet holds {about(bal!)} GRAM. Listing all of them needs about {about(need)} GRAM with network fees. Top up first, or start now and top up when you are asked.</div>}
            <div className="cta"><button className="btn" disabled={top === undefined} onClick={onStart}>Start</button></div>
        </div>
    );
}

// ---------- 2. approve in batches ----------
function Run({ plan, setPlan, me, sales, ready, reload, onBack, onMyTrades }: { plan: Plan; setPlan: (p: Plan | null) => void; me: string; sales: SaleLike[]; ready: boolean; reload: () => void; onBack: () => void; onMyTrades: () => void }) {
    const [tc] = useTonConnectUI();
    const size = useBatch();
    const meA = Address.parse(me);
    const [sheet, setSheet] = useState<Sheet | null>(null);
    const [note, setNote] = useState<Note | null>(null);
    const [busy, setBusy] = useState(false);
    const sending = useRef(false);
    const [skipped, setSkipped] = useState<Set<string>>(new Set());
    const [ending, setEnding] = useState(false);
    const [, tick] = useState(0);
    const sent = useRef<{ nft: string; dest: Address; payload?: string; at: number }[]>([]);
    const planRef = useRef(plan); planRef.current = plan;

    const states: RowState[] = plan.rows.map((r) => rowState(r, meA, sales));
    const t = now();
    const held = plan.rows.filter((r, i) => isHeld(plan.holds[r.nft], states[i], t));
    const next = ready ? nextBatch(plan.rows, states, plan.holds, skipped, size, t) : null;
    const live = states.filter((s) => s.state === 'live').length;
    const created = states.filter((s) => s.state === 'live' || s.state === 'created').length;
    const left = plan.rows.filter((r, i) => (states[i].state === 'todo' || states[i].state === 'created') && !skipped.has(r.nft)).length;

    // While something is on its way: ask the network about each message, and read the listings again.
    useEffect(() => {
        if (!held.length) return;
        let on = true, n = 0;
        const step = async () => {
            if (!on || document.visibilityState !== 'visible') return;
            tick((x) => x + 1);
            if (n++ % 2 === 0) reload();
            for (const s of [...sent.current]) {
                const r = await checkDelivery(s.dest, meA, s.at, s.payload).catch(() => null);
                if (!on || !r) continue;
                sent.current = sent.current.filter((x) => x !== s);
                if (r === 'failed') {
                    const p = planRef.current; const holds = { ...p.holds }; delete holds[s.nft];
                    const name = p.rows.find((x) => x.nft === s.nft)?.name ?? 'One item';
                    setSkipped((old) => new Set(old).add(s.nft));
                    setPlan({ ...p, holds });
                    setNote({ tone: 'st-amber', title: `${name} was refused`, text: 'The network did not accept this one, so its GRAM came back minus a small fee. It is set aside; the others carry on. You can try it again below.' });
                }
            }
        };
        const id = setInterval(step, 5000);
        return () => { on = false; clearInterval(id); };
    }, [held.length > 0, me]);
    useEffect(() => { if (note?.tone === 'st-blue' && !held.length) setNote(null); }, [held.length]);

    const prepare = async () => {
        if (!next || busy) return;
        setBusy(true); setNote(null);
        try {
            const msgs = next.phase === 'create' ? await bulkCreateMsgs(next.rows, meA)
                : await bulkLockMsgs(next.rows.map((row) => ({ row, sale: (states[plan.rows.indexOf(row)] as { sale: Address }).sale })), meA);
            const need = msgs.reduce((a, m) => a + BigInt(m.amount), 0n) + toNano('0.05');
            const bal = await client.getBalance(meA);
            if (bal < need) { setNote({ tone: 'st-amber', title: 'Not enough GRAM for this step', text: `Your wallet holds ${about(bal)} GRAM and this approval needs about ${about(need)}. Nothing was sent. Top up, then try again.` }); return; }
            setSheet({ phase: next.phase, rows: next.rows, msgs }); haptic('light');
        } catch (e) {
            if (e instanceof BulkRefusal) {
                if (e.nft) setSkipped((old) => new Set(old).add(e.nft));
                setNote({ tone: 'st-amber', title: e.nft ? 'One item was set aside' : 'Not possible right now', text: `${e.message} Nothing was sent.${e.nft ? ' You can carry on with the others.' : ''}` });
                reload();
            } else setNote({ tone: 'st-amber', title: "Couldn't prepare this step", text: 'The network data service is busy. Nothing was sent. Try again in a moment.' });
        } finally { setBusy(false); }
    };

    const go = async () => {
        if (!sheet || sending.current) return;   // a quick double tap must not open two wallet requests
        const s = sheet; setSheet(null);
        if (TEST_COPY) { setNote({ tone: 'st-grey', title: 'Nothing was sent', text: TEST_COPY_TEXT.replace(/^Nothing was sent\. /, '') }); return; }
        const acc = tc.account?.address;
        if (!acc || !Address.parse(acc).equals(meA)) { setNote({ tone: 'st-grey', title: 'Nothing was sent', text: 'Another wallet is connected now. Connect the wallet that holds these items.' }); return; }
        sending.current = true; setBusy(true);
        const at = now();
        const before = planRef.current;
        // Saved before the wallet opens: if this app is closed while the wallet is signing, the items stay on hold.
        setPlan({ ...before, holds: { ...before.holds, ...Object.fromEntries(s.rows.map((r) => [r.nft, { phase: s.phase, until: at + HOLD }])) } });
        const watch = () => { sent.current = [...sent.current, ...s.rows.map((r, i) => ({ nft: r.nft, dest: Address.parse(s.msgs[i].address), payload: s.msgs[i].payload, at }))]; };
        try {
            await tc.sendTransaction({ network: CHAIN_ID, validUntil: at + 300, messages: s.msgs.map((m) => ({ address: m.address, amount: m.amount, payload: m.payload })) });
            watch();
            setNote({ tone: 'st-blue', title: 'Sent. Waiting for the network…', text: 'Usually 10 to 30 seconds. This screen moves on by itself.' });
            haptic('success');
        } catch (e) {
            const o = classifySendError(e);
            if (o.state === 'not_sent') {
                const holds = { ...planRef.current.holds }; for (const r of s.rows) delete holds[r.nft];
                setPlan({ ...planRef.current, holds });
                setNote({ tone: 'st-grey', title: o.title, text: o.text });
            } else {
                watch();   // it may have been signed: keep the hold and look on the network
                setNote({ tone: 'st-amber', title: o.title, text: 'Twinseal is checking the network. If nothing shows up in about 5 minutes, you can approve these again here, without paying twice.' });
            }
            haptic('warning');
        } finally { sending.current = false; setBusy(false); }
    };

    const label = !ready ? 'Checking your listings…' : busy ? 'Checking each item…' : next
        ? next.phase === 'create' ? `Create ${next.rows.length} ${next.rows.length === 1 ? 'listing' : 'listings'}` : `Lock ${next.rows.length} ${next.rows.length === 1 ? 'item' : 'items'} and go live`
        : 'Waiting for the network…';
    const done = ready && left === 0 && !held.length;
    const toCreate = plan.rows.filter((r, i) => states[i].state === 'todo' && !skipped.has(r.nft)).length;
    const toLock = plan.rows.filter((r, i) => (states[i].state === 'todo' || states[i].state === 'created') && !skipped.has(r.nft)).length;
    const remain = approvals(toCreate, size) + approvals(toLock, size);
    return (
        <div className="stack withcta">
            <Bar onBack={onBack} />
            <h1 className="h1">{done ? `${live} ${live === 1 ? 'item is' : 'items are'} live` : `${live} of ${plan.rows.length} live`}</h1>
            <div className="steprow"><span className={'dot ' + (created === plan.rows.length ? 'done' : 'now')}>{created === plan.rows.length ? '✓' : '1'}</span>
                <div><b>Create the listings · {created} of {plan.rows.length}</b><div className="small muted">Your items stay in your wallet.</div></div></div>
            <div className="steprow"><span className={'dot ' + (live === plan.rows.length ? 'done' : next?.phase === 'lock' ? 'now' : '')}>{live === plan.rows.length ? '✓' : '2'}</span>
                <div><b>Lock the items · {live} of {plan.rows.length}</b><div className="small muted">Each one goes on sale as soon as it is locked. Only you can cancel and get it back.</div></div></div>
            {note && <div className={'status ' + note.tone} role="status" aria-live="polite"><b>{note.title}</b><div className="small">{note.text}</div></div>}
            {!done && remain > 0 && <div className="small muted2">About {remain} more {remain === 1 ? 'approval' : 'approvals'}. You can leave now and carry on later from Sell › List many at once.</div>}
            <div className="card table">
                {plan.rows.map((r, i) => {
                    const st = states[i]; const h = isHeld(plan.holds[r.nft], st, t); const off = skipped.has(r.nft) && (st.state === 'todo' || st.state === 'created');
                    return (
                        <div className="trow bulkline" key={r.nft}><span className="grow"><b>{r.name}</b> <span className="muted">{ton(r.price)} GRAM</span>
                            {st.state === 'conflict' && <span className="small warnc block">{st.why}</span>}</span>
                            {off ? <button className="link small" onClick={() => { const s = new Set(skipped); s.delete(r.nft); setSkipped(s); }}>Try again</button>
                                : <span className={'small ' + (st.state === 'live' ? 'ok' : st.state === 'conflict' ? 'warnc' : 'muted')}>{!ready ? '…' : st.state === 'live' ? '✓ Live' : st.state === 'conflict' ? 'Check' : h ? 'On its way…' : st.state === 'created' ? 'Ready to lock' : 'Waiting'}</span>}
                        </div>
                    );
                })}
            </div>
            {!done && (ending
                ? <div className="note small stack tight"><div>This only clears the list here. Listings already created stay under My trades, where you can finish or cancel them.</div>
                    <div className="row"><button className="ghost sm grow" onClick={() => setEnding(false)}>Keep the list</button><button className="ghost sm grow" disabled={busy || held.length > 0} onClick={() => setPlan(null)}>{held.length ? 'Wait: something is on its way' : 'Clear the list'}</button></div></div>
                : <button className="link" onClick={() => setEnding(true)}>Stop and clear this list</button>)}
            <div className="cta">
                {done ? <button className="btn" onClick={() => { setPlan(null); onMyTrades(); }}>Done, see My trades</button>
                    : <button className="btn" disabled={!next || busy} onClick={prepare}>{label}</button>}
            </div>
            {sheet && <BatchSheet s={sheet} onBack={() => setSheet(null)} onGo={go} />}
        </div>
    );
}

/** The check-before-you-sign sheet for a batch: every item, its price, what is sent, and every full address. */
export function BatchSheet({ s, onBack, onGo }: { s: Sheet; onBack: () => void; onGo: () => void }) {
    const total = s.msgs.reduce((a, m) => a + BigInt(m.amount), 0n);
    const n = s.rows.length;
    const create = s.phase === 'create';
    return (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Check before you sign">
            <div className="sheet">
                <div className="grab" />
                <h2 className="h2">Check before you sign</h2>
                <p className="small muted2">{create ? `Creates ${n} ${n === 1 ? 'listing' : 'listings'} at the prices below. Your items stay in your wallet for now.` : `Locks ${n} ${n === 1 ? 'item' : 'items'}. Each one goes on sale at the price below as soon as it is locked.`}</p>
                <div className="card table">
                    {s.rows.map((r, i) => (
                        <div className="trow" key={r.nft}><span className="row bulkitem"><Monogram name={r.name} size={32} /><span className="grow"><b>{r.name}</b><span className="small muted block">sends {fromNano(BigInt(s.msgs[i].amount))} GRAM</span></span></span>
                            <span className="right"><b>{ton(r.price)} GRAM</b><span className="small muted block">sale price</span></span></div>
                    ))}
                    <div className="trow total"><b>You send now</b><b>{fromNano(total)} GRAM</b></div>
                </div>
                <div className="small muted">{create ? 'The unused part of each setup comes back when that listing closes.' : `About ${GAS.nftIntoSale} GRAM each is gas and the unused part is refunded. Anything above that is Telegram's 1 GRAM rule: it stays inside the item.`}</div>
                {create ? (
                    <div className="addrblock">
                        <div className="row"><b className="small">All go to: the Twinseal registry</b><span className="tag">Goes to</span></div>
                        <div className="small muted2">Your wallet shows this address {n} {n === 1 ? 'time' : 'times'}. It must match every character.</div>
                        <code className="addr">{REGISTRY!.toString()}</code>
                    </div>
                ) : s.rows.map((r, i) => (
                    <div className="addrblock" key={r.nft}>
                        <div className="row"><b className="small">{r.name}</b><span className="tag">Moves</span></div>
                        <div className="small muted2">Your wallet sends the instruction to the item itself:</div>
                        <code className="addr">{Address.parse(s.msgs[i].address).toString()}</code>
                        <div className="small muted2">It moves into your own listing, which only you can cancel:</div>
                        <code className="addr">{Address.parse(s.msgs[i].moveTo!).toString()}</code>
                    </div>
                ))}
                <button className="btn" onClick={onGo}>{create ? `Yes, create ${n} ${n === 1 ? 'listing' : 'listings'}` : `Yes, lock ${n} ${n === 1 ? 'item' : 'items'}`}</button>
                <button className="ghost" onClick={onBack}>Back</button>
            </div>
        </div>
    );
}
