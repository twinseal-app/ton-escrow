// Alerts (items 40, 42, 84): a button on the Market and in My trades, and a sheet to turn alerts on, choose
// how often, which kinds and an optional max price. Off by default. The messages come from the bot in
// the person's own chat with it; the chat server does the checks (chat-server/src/listings.ts).
import { useEffect, useState } from 'react';
import { BOT_USERNAME, HAS_DOMAINS, HAS_GIFTS } from '../config';
import { ALERT_EVERY, AlertKind, ChatError, ListingAlerts, chatErrorText, cleanMaxPrice, everyText, shortAddr } from '../chatCore';
import { chatApi, chatConfigured, useChatAuth } from './Chat';
import { haptic, inTelegram, openTelegram } from '../tg';

const KIND_TEXT: Record<AlertKind, string> = { username: 'Usernames', number: 'Numbers', gift: 'Gifts', domain: '.ton domains' };
const tgApp = () => (window as any).Telegram?.WebApp;
/** A Telegram bot username, as Telegram allows them. Anything else is never put into a t.me link (8-AI review, part 18). */
export const botName = (b: unknown): string | null => (typeof b === 'string' && /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(b) ? b : null);

/** Asks Telegram to let the bot message this person (Mini App "allow messages"). Resolves true when
 *  allowed, or when this Telegram version can't ask (the server's confirmation decides then). */
function askWriteAccess(): Promise<boolean> {
    return new Promise((resolve) => {
        const w = tgApp();
        // Some Telegram apps never answer when the bot may already message the person: after 6 seconds
        // go on anyway (the server's confirmation message decides, and says so if the bot can't).
        const timer = setTimeout(() => resolve(true), 6000);
        const done = (ok: boolean) => { clearTimeout(timer); resolve(ok); };
        try {
            if (!w?.requestWriteAccess || (w.isVersionAtLeast && !w.isVersionAtLeast('6.9'))) { done(true); return; }
            w.requestWriteAccess((ok: boolean) => done(!!ok));
        } catch { done(true); }
    });
}

function openBot(bot: string) {
    openTelegram(`https://t.me/${bot}?start=alerts`);
}

/** Remembered on this device only, so the button can show "On" without asking the server: the app
 *  sends Telegram login data to the chat server only once the person opens this sheet (Privacy page). */
const SEEN_KEY = 'twinseal_listing_alerts';
const remembered = (): string => { try { return localStorage.getItem(SEEN_KEY) || ''; } catch { return ''; } };
// Recap only says "Recap", not "On": the alerts themselves are off then (8-AI review, part 18).
const remember = (s: ListingAlerts) => { try { if (s.on || s.recap || s.trades) localStorage.setItem(SEEN_KEY, s.on ? (s.every === 24 ? 'Daily' : `${s.every}h`) : s.trades ? 'On' : 'Recap'); else localStorage.removeItem(SEEN_KEY); } catch { /* storage unavailable */ } };

/** The "Alerts" button (Market, and My trades with a `hint` line beside it). Hidden when chat isn't set up for this build or outside Telegram. */
export function AlertsButton({ me, hint }: { me: string; hint?: string }) {
    const [label, setLabel] = useState(remembered);
    const [open, setOpen] = useState(false);
    const [st, setSt] = useState<ListingAlerts | null>(null);
    const [loadErr, setLoadErr] = useState('');
    const usable = chatConfigured() && inTelegram();
    useEffect(() => {
        if (!open) return;
        let live = true;
        setLoadErr('');
        chatApi().listingAlerts().then((r) => { if (!live) return; setSt(r); remember(r); setLabel(remembered()); }).catch((e) => { if (live) setLoadErr(chatErrorText(e)); });
        return () => { live = false; };
    }, [open]);
    if (!usable) return null;
    const saved = (r: ListingAlerts) => { setSt(r); remember(r); setLabel(remembered()); };
    // Each opening starts from the server's current answer, never from what an earlier opening saw
    // (alerts may have been stopped in the bot meanwhile) (8-AI review, part 18).
    const close = () => { setOpen(false); setSt(null); };
    const button = (
            <button className={'chip bell' + (label ? ' on' : '')} onClick={() => setOpen(true)} aria-label="Alerts">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
                {hint && label ? 'Alerts' : label || 'Alerts'}
            </button>
    );
    return (
        <>
            {hint ? <div className="row"><span className="small muted2 grow">{hint}</span>{button}</div> : button}
            {open && (st
                ? <AlertsSheet me={me} initial={st} onClose={close} onSaved={saved} />
                : <div className="modal" role="dialog" aria-modal="true" aria-label="Alerts" onClick={close}>
                    <div className="sheet" onClick={(e) => e.stopPropagation()}>
                        <div className="grab" />
                        <h2 className="h2">Alerts</h2>
                        {loadErr ? <div className="warnc small">{loadErr}</div> : <p className="muted">Loading…</p>}
                        <button className="ghost" onClick={close}>Close</button>
                    </div>
                </div>)}
        </>
    );
}

function AlertsSheet({ me, initial, onClose, onSaved }: { me: string; initial: ListingAlerts; onClose: () => void; onSaved: (s: ListingAlerts) => void }) {
    const kindsOffered: AlertKind[] = [...(['username', 'number'] as AlertKind[]), ...(HAS_GIFTS ? ['gift' as AlertKind] : []), ...(HAS_DOMAINS ? ['domain' as AlertKind] : [])];
    const [on, setOn] = useState(initial.on ?? false);
    const [every, setEvery] = useState<number>(initial.on ? initial.every : 24);
    const [kinds, setKinds] = useState<AlertKind[]>((initial.kinds ?? kindsOffered).filter((k) => kindsOffered.includes(k)));
    const [price, setPrice] = useState(initial.maxPrice ?? '');
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const [needStart, setNeedStart] = useState(false);
    const [done, setDone] = useState('');
    const bot = botName(initial.bot) || botName(BOT_USERNAME) || 'TwinsealBot';
    const unavailable = initial.available === false && !initial.on;

    const [recap, setRecap] = useState(!!initial.recap);
    const saveRecap = async (want: boolean) => {
        setErr(''); setDone(''); setNeedStart(false); setBusy(true);
        try {
            if (want && !initial.on && !(await askWriteAccess())) {
                setNeedStart(true);
                setErr(`The recap needs your OK for @${bot} to message you. Nothing was turned on.`);
                return;
            }
            const r = await chatApi().setSalesRecap(want);
            onSaved(r);
            setRecap(!!r.recap);
            haptic('success');
            setDone(r.recap ? `Daily sales recap is on. @${bot} just sent you a confirmation.` : 'Daily sales recap is off.');
        } catch (e) {
            haptic('error');
            if (e instanceof ChatError && e.code === 'bot-cant-message') setNeedStart(true);
            setErr(chatErrorText(e));
        } finally { setBusy(false); }
    };

    // Trade alerts (item 84): need the wallet you confirmed for chat, so the server knows which trades are yours.
    const [trades, setTrades] = useState(!!initial.trades);
    const { auth, sameWallet, signIn } = useChatAuth(me);
    const wallet = auth.wallet ?? initial.wallet ?? null;
    const saveTrades = async (want: boolean) => {
        setErr(''); setDone(''); setNeedStart(false); setBusy(true);
        try {
            if (want && !(await askWriteAccess())) {
                setNeedStart(true);
                setErr(`Trade alerts need your OK for @${bot} to message you. Nothing was turned on.`);
                return;
            }
            const r = await chatApi().setTradeAlerts(want);
            onSaved(r);
            setTrades(!!r.trades);
            haptic('success');
            setDone(r.trades ? `Trade alerts are on. @${bot} just sent you a confirmation.` : 'Trade alerts are off. Nothing about them is kept.');
        } catch (e) {
            haptic('error');
            if (e instanceof ChatError && e.code === 'bot-cant-message') setNeedStart(true);
            setErr(chatErrorText(e));
        } finally { setBusy(false); }
    };

    const toggleKind = (k: AlertKind) => setKinds((ks) => (ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]));

    const save = async (wantOn: boolean) => {
        setErr(''); setDone(''); setNeedStart(false);
        let body: Parameters<ReturnType<typeof chatApi>['setListingAlerts']>[0];
        if (!wantOn) body = { on: false };
        else {
            if (!kinds.length) { setErr('Choose at least one kind of item.'); return; }
            const mp = cleanMaxPrice(price);
            if (mp === 'bad') { setErr('Max price must be a number of GRAM, like 50 or 12.5 (leave it empty for any price).'); return; }
            body = { on: true, every, kinds, maxPrice: mp };
        }
        setBusy(true);
        try {
            if (wantOn && !initial.on && !(await askWriteAccess())) {
                setNeedStart(true);
                setErr(`Alerts need your OK for @${bot} to message you. Nothing was turned on.`);
                return;
            }
            const r = await chatApi().setListingAlerts(body);
            onSaved(r);
            setOn(r.on);
            haptic('success');
            setDone(r.on
                ? (initial.on ? 'Saved.' : `Alerts are on. @${bot} just sent you a confirmation.`)
                : 'Alerts are off. Nothing about your alerts is kept.');
        } catch (e) {
            haptic('error');
            if (e instanceof ChatError && e.code === 'bot-cant-message') setNeedStart(true);
            setErr(chatErrorText(e));
        } finally { setBusy(false); }
    };

    return (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Alerts" onClick={onClose}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
                <div className="grab" />
                <h2 className="h2">Alerts</h2>
                <div className="small muted2">Messages from @{bot} in your chat with the bot. Choose what you want. Turn any of them off here, with the Stop button in a message, or by sending /stop.</div>
                {unavailable && <div className="warnc small">Alerts are paused right now. Try again later.</div>}
                <div className="card stack tight">
                    <label className="row left alertrow">
                        <span className="grow"><b>Your trades</b><span className="small muted2 block">Your item sold, someone made or accepted an offer, your turn in a private deal, or a refund is ready.</span></span>
                        <input type="checkbox" role="switch" className="switch" checked={trades} disabled={busy || !wallet || (unavailable && !trades)}
                            onChange={() => saveTrades(!trades)} aria-label="Alerts about your trades" />
                    </label>
                    {wallet
                        ? <div className="small muted">{`Watches the wallet you confirmed: ${shortAddr(wallet)}.`}{me && auth.state === 'in' && !sameWallet ? ' You are connected with a different wallet now; to watch that one, confirm it under Chats.' : ''}</div>
                        : auth.state === 'checking' ? <div className="small muted">Checking your wallet…</div>
                        : <>
                            <div className="small muted">First confirm your wallet, so the bot knows which trades are yours. Your wallet signs a one-time code: nothing is sent, no cost. It reconnects once to do this. The same confirmation is used for Chats.</div>
                            {auth.error && <div className="warnc small" role="alert">{auth.error}</div>}
                            <button className="ghost sm" disabled={auth.state === 'signing'} onClick={signIn}>{auth.state === 'signing' ? 'Waiting for your wallet…' : 'Confirm wallet'}</button>
                        </>}
                </div>
                <label className="row left alertrow card">
                    <span className="grow"><b>New listings</b><span className="small muted2 block">A short list of what is new on Twinseal. No message when nothing is new.</span></span>
                    <input type="checkbox" role="switch" className="switch" checked={on} disabled={busy || unavailable}
                        onChange={() => { if (initial.on) save(!on); else setOn(!on); }} aria-label="New-listing alerts" />
                </label>
                {on && <>
                    <div className="stack">
                        <b className="small">How often</b>
                        <div className="chips">
                            {ALERT_EVERY.map((h) => <button key={h} className={'chip' + (every === h ? ' on' : '')} onClick={() => setEvery(h)}>{everyText(h)}</button>)}
                        </div>
                    </div>
                    <div className="stack">
                        <b className="small">What to include</b>
                        <div className="chips">
                            {kindsOffered.map((k) => <button key={k} className={'chip' + (kinds.includes(k) ? ' on' : '')} aria-pressed={kinds.includes(k)} onClick={() => toggleKind(k)}>{KIND_TEXT[k]}</button>)}
                        </div>
                    </div>
                    <label className="stack">
                        <b className="small">Max price (optional)</b>
                        <input inputMode="decimal" placeholder="Any price" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Max price in GRAM" />
                        <span className="small muted2">In GRAM. Only listings at or below this price.</span>
                    </label>
                    <button className="btn" disabled={busy} onClick={() => save(true)}>{busy ? 'Saving…' : initial.on ? 'Save changes' : 'Turn on alerts'}</button>
                </>}
                <label className="row left alertrow card">
                    <span className="grow"><b>Daily sales recap</b><span className="small muted2 block">Once a day: items sold on Twinseal, with prices. Never who bought or sold. No message on days with no sales.</span></span>
                    <input type="checkbox" role="switch" className="switch" checked={recap} disabled={busy || (unavailable && !recap)}
                        onChange={() => saveRecap(!recap)} aria-label="Daily sales recap" />
                </label>
                {err && <div className="warnc small">{err}</div>}
                {needStart && <button className="ghost" onClick={() => openBot(bot)}>Open @{bot} and press Start</button>}
                {done && <div className="small" role="status">{done}</div>}
                <div className="small muted">Alerts are not advice to buy. Always check the item in the app before you pay. Alerts can arrive late: for a deadline, also check My trades yourself. We keep only your Telegram ID, these choices, when we last sent you a list and which trade alerts you got, and delete them when you turn each one off.</div>
                <button className="ghost" onClick={onClose}>Close</button>
            </div>
        </div>
    );
}
