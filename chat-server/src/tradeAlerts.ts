// Trade alerts (item 84, owner's choice 22 Dec 2026).
//
// People who confirmed their wallet for chat can ask @TwinsealBot to tell them when something happens in their OWN
// trades:
//   sold    your listing was bought, or your private deal was completed
//   bought  your offer was accepted
//   offer   someone made an offer on an item you hold (in your wallet or in your open Twinseal listing)
//   lock    private deal: your buyer has committed or paid, and your item is not locked in yet
//   pay     private deal: the seller locked the item, it is your turn to pay
//   refund  an offer or deal ran out and what you put in can come back
//
// Everything comes from the blockchain, read by the same run that keeps the sales recap (sales.ts): only genuine
// Twinseal trades, and an item is named only when its collection is allowed and confirms it. An alert never
// contains a wallet address or anything another person typed, and it can't move GRAM or items.
//
// What is stored: `trade_alerts` (who turned it on) and `trade_alert_log` (which alert about which trade was queued or
// sent, so the same one never goes out twice). No wallet is written to either: the person is found through the wallet
// link that deal chat already keeps, at the moment something happens.
import { Address } from '@ton/core';
import { ChainUnavailable } from './chain';
import { KIND_WORD, gram } from './items';
import type { RunDeps } from './listings';

type DB = RunDeps['db'];
export type TradeEvent = 'sold' | 'bought' | 'offer' | 'lock' | 'pay' | 'refund';
/** An open trade as read from the chain just now. */
export type OpenTrade =
    | { kind: 'sale'; seller: Address }
    | { kind: 'offer'; nft: Address; collection: Address; price: bigint; expiry: number; buyer: Address }
    | { kind: 'deal'; nft: Address; collection: Address; price: bigint; expiry: number; seller: Address; buyer: Address; sellerDeposited: boolean; buyerPaid: boolean; buyerCommitted: boolean };
export type ItemName = { label: string | null; kind: number };

export const TRADE_STOP = 'trade_alerts_off';
export const TRADE_CONFIRM = 'Trade alerts are on. You get a message here when your item sells, when someone makes you an offer or accepts yours, when it is your turn in a private deal, and when a refund is ready.\n\n'
    + 'Alerts can arrive late, so for anything with a deadline also check My trades yourself. Tap Stop trade alerts below or send /stop to turn them off.';

const OWNER_RECHECK = 6 * 3600;     // an offer whose item's owner has no alerts on is looked at again after this
const WATCHED_RECHECK = 15 * 60;    // trades of people with alerts on are read every run instead of about hourly
const PER_DAY = 20;                 // offers and "your turn" alerts one person can get per day: other people cause these
const SEND_WITHIN = 6 * 3600;       // an alert that could not be sent for this long is dropped, not sent stale
const SENDS_PER_RUN = 25;

/** Is anyone using trade alerts? When not, no extra blockchain read is ever made. */
export async function anyoneListening(db: DB): Promise<boolean> {
    return !!(await db.prepare('SELECT 1 AS x FROM trade_alerts LIMIT 1').first());
}

async function listening(db: DB, wallets: Address[]): Promise<boolean> {
    for (const w of wallets) {
        if (await db.prepare('SELECT 1 AS x FROM trade_alerts a JOIN users u ON u.tg_id = a.tg_id WHERE u.wallet = ?').bind(w.toRawString()).first()) return true;
    }
    return false;
}

interface Note { address: string; event: TradeEvent; wallet: Address; item: ItemName | null; price: bigint; expiry?: number; t: number; silent?: boolean }

/** Queues one alert for whoever has this wallet confirmed and trade alerts on (nobody = nothing is written).
 *  Never twice for the same trade, event and person. `silent` only remembers it, so it is not looked at again. */
export function queueAlert(db: DB, n: Note) {
    const capped = n.event === 'offer' || n.event === 'pay' || n.event === 'lock';
    return db.prepare(`INSERT OR IGNORE INTO trade_alert_log (address, event, tg_id, label, item_kind, price, expiry, at, sent_at)
        SELECT ?1, ?2, a.tg_id, ?3, ?4, ?5, ?6, ?7, ?8 FROM trade_alerts a JOIN users u ON u.tg_id = a.tg_id WHERE u.wallet = ?9
        ${capped ? `AND (SELECT COUNT(*) FROM trade_alert_log x WHERE x.tg_id = a.tg_id AND x.at > ?7 - 86400 AND x.event IN ('offer', 'pay', 'lock')) < ${PER_DAY}` : ''}`)
        .bind(n.address, n.event, n.item?.label ?? null, n.item?.kind ?? null, Number(n.price), n.expiry ?? null, n.t, n.silent ? n.t : null, n.wallet.toRawString());
}

/** Alerts for a trade that has just completed. `parties` as in sales.ts: [seller, buyer], or [buyer] for an offer. */
export function completedAlert(db: DB, address: string, kind: 'sale' | 'offer' | 'deal', parties: Address[], item: ItemName, price: bigint, t: number) {
    return queueAlert(db, { address, event: kind === 'offer' ? 'bought' : 'sold', wallet: parties[0], item, price, t });
}

/** Who holds the item: a wallet, or the seller of the open Twinseal listing it sits in. */
async function holder(d: RunDeps, nft: Address): Promise<Address | null> {
    const info = await d.reads!.nftData(nft);
    if (!info) return null;
    const listed = await d.db.prepare("SELECT 1 AS x FROM trades WHERE address = ? AND kind = 'sale' AND state = 'open'").bind(info.owner.toRawString()).first();
    if (!listed) return info.owner;
    const st = await d.reads!.saleState(info.owner);
    // The trades table takes contracts from the registry's own deploy messages, at the address their code and data give.
    return st && st.deployed && st.active && !st.closed && st.cfg.nft.equals(nft) ? st.cfg.seller : null;
}

/** Looks at a trade that is still open and queues what its people should know. Returns when to look again.
 *  Throws ChainUnavailable when the blockchain can't be read now: nothing is decided, the next run tries again. */
export async function openTradeAlerts(d: RunDeps, address: string, x: OpenTrade, t: number, nameItem: (nft: Address, collection: Address) => Promise<ItemName | null>, normal: number): Promise<number> {
    if (x.kind === 'sale') return t + ((await listening(d.db, [x.seller])) ? WATCHED_RECHECK : normal);
    const seen = (await d.db.prepare('SELECT event, tg_id, at FROM trade_alert_log WHERE address = ?').bind(address).all<{ event: TradeEvent; tg_id: number; at: number }>()).results;
    const expired = t >= x.expiry;
    const todo: { event: TradeEvent; wallet: Address }[] = [];
    if (x.kind === 'offer') {
        if (expired) todo.push({ event: 'refund', wallet: x.buyer });
        else if (!seen.some((s) => s.event === 'offer' && (s.tg_id !== 0 || s.at > t - OWNER_RECHECK))) {
            // Holder (2 reads); the loop in checkTrades has booked 4 for the state and the item's name.
            if (d.budget.left < 6 || !(await d.chainBook(2))) throw new ChainUnavailable();
            const who = await holder(d, x.nft);
            if (who && !who.equals(x.buyer) && (await listening(d.db, [who]))) todo.push({ event: 'offer', wallet: who });
            else await d.db.prepare("INSERT INTO trade_alert_log (address, event, tg_id, price, at, sent_at) VALUES (?1, 'offer', 0, 0, ?2, ?2) ON CONFLICT(address, event, tg_id) DO UPDATE SET at = ?2").bind(address, t).run();
        }
    } else if (expired) {
        // Mirrors closeOut in deal.tact: deposits go back; a side that didn't do its part while the other did loses its commitment.
        if (x.sellerDeposited || !x.buyerPaid) todo.push({ event: 'refund', wallet: x.seller });
        if (x.buyerPaid || (x.buyerCommitted && !x.sellerDeposited)) todo.push({ event: 'refund', wallet: x.buyer });
    } else if (x.sellerDeposited && !x.buyerPaid) todo.push({ event: 'pay', wallet: x.buyer });
    else if (!x.sellerDeposited && (x.buyerPaid || x.buyerCommitted)) todo.push({ event: 'lock', wallet: x.seller });

    let item: ItemName | null | undefined;
    for (const n of todo) {
        const who = await d.db.prepare('SELECT a.tg_id FROM trade_alerts a JOIN users u ON u.tg_id = a.tg_id WHERE u.wallet = ?').bind(n.wallet.toRawString()).first<{ tg_id: number }>();
        if (!who || seen.some((s) => s.event === n.event && s.tg_id === who.tg_id)) continue;
        if (item === undefined) {
            if (d.budget.left < 3) throw new ChainUnavailable();
            item = await nameItem(x.nft, x.collection);
        }
        // Offers and deals over items the app does not trade (or copies of them) are never announced. A refund always is.
        await queueAlert(d.db, { address, event: n.event, wallet: n.wallet, item, price: x.price, expiry: x.expiry, t, silent: !item && n.event !== 'refund' }).run();
    }
    const watched = x.kind === 'deal' && !expired && (await listening(d.db, [x.seller, x.buyer]));
    const next = t + (watched ? WATCHED_RECHECK : normal);
    return expired ? next : Math.min(next, x.expiry + 60);
}

// ---------- the messages ----------
export interface QueuedAlert { address: string; event: TradeEvent; tg_id: number; label: string | null; item_kind: number | null; price: number; expiry: number | null; kind: 'sale' | 'offer' | 'deal' | null }

function timeLeft(expiry: number | null, t: number): string {
    const h = Math.floor(((expiry ?? 0) - t) / 3600);
    return h >= 48 ? `about ${Math.floor(h / 24)} days` : h >= 2 ? `about ${h} hours` : h === 1 ? 'about an hour' : 'less than an hour';
}

/** Plain text: a name checked on-chain, the price, and what to do. Never a wallet, never anything a person typed. */
export function tradeAlertText(a: QueuedAlert, t: number): string {
    const item = a.label ?? (KIND_WORD[a.item_kind ?? 0] ?? 'An item').replace(/^A/, 'a');
    const p = gram(a.price);
    const body = {
        sold: `Sold: ${item} for ${p}.\n\nThe item went to the buyer and your GRAM was sent to your wallet in the same step. See it in My trades → History.`,
        bought: `Your offer was accepted: ${item} for ${p}.\n\nThe item was sent to your wallet in the same step. See it in My trades → History.`,
        offer: `New offer for ${item}: ${p}.\n\nIt runs out in ${timeLeft(a.expiry, t)}. Accept it in My trades if you like it. If not, you don't need to do anything.`,
        lock: `Your turn in a private deal: your buyer is ready. Lock ${item} in the deal (price ${p}).\n\nThe deadline is in ${timeLeft(a.expiry, t)}.`,
        pay: `Your turn in a private deal: ${item} is locked in and waits for your ${p}.\n\nThe deadline is in ${timeLeft(a.expiry, t)}. Only pay if you agreed to this deal: check the item, the price and the seller's wallet in the app first.`,
        refund: a.kind === 'offer'
            ? `Your offer for ${item} ran out. Your ${p} can come back to you.\n\nTap "Get my GRAM back" in My trades, or wait for our helper bot, usually within half an hour, sometimes longer.`
            : `A private deal for ${item} (${p}) passed its deadline. What you put in can come back to you.\n\nTap "Get deposits back" in My trades, or wait for our helper bot, usually within half an hour, sometimes longer.`,
    }[a.event];
    return `${body}\n\nTwinseal never asks you to send GRAM or sign anything outside the app.`;
}

export function tradeAlertButtons(bot: string, a: QueuedAlert, testnet: boolean) {
    const deal = a.kind === 'deal' && a.event !== 'sold';
    const start = deal ? 'deal_' + Address.parseRaw(a.address).toString({ urlSafe: true, bounceable: true, testOnly: testnet }) : 'trades';
    return { inline_keyboard: [[{ text: deal ? 'Open the deal' : 'Open My trades', url: `https://t.me/${bot}?startapp=${start}` }], [{ text: 'Stop trade alerts', callback_data: TRADE_STOP }]] };
}

/** Sends what is queued, oldest first. */
export async function sendTradeAlerts(d: RunDeps, t: number): Promise<number> {
    if (!d.sending) return 0;
    let sent = 0;
    const { results } = await d.db.prepare(`SELECT l.address, l.event, l.tg_id, l.label, l.item_kind, l.price, l.expiry, tr.kind FROM trade_alert_log l
        JOIN trade_alerts a ON a.tg_id = l.tg_id LEFT JOIN trades tr ON tr.address = l.address
        WHERE l.sent_at IS NULL AND l.at > ?1 ORDER BY l.at LIMIT ?2`).bind(t - SEND_WITHIN, SENDS_PER_RUN).all<QueuedAlert>();
    const gone = new Set<number>();
    for (const a of results) {
        if (d.budget.left < 1) break;
        if (gone.has(a.tg_id)) continue;
        const status = await d.tg('sendMessage', { chat_id: a.tg_id, text: tradeAlertText(a, t), disable_web_page_preview: true, reply_markup: tradeAlertButtons(d.bot, a, d.testnet) });
        if (status === 200) {
            await d.db.prepare('UPDATE trade_alert_log SET sent_at = ?4 WHERE address = ?1 AND event = ?2 AND tg_id = ?3').bind(a.address, a.event, a.tg_id, t).run();
            sent++;
        } else if (status === 403 || status === 400) {
            // Blocked the bot or deleted their account: stop for good.
            await d.db.batch(tradeAlertsOff(d.db, a.tg_id));
            gone.add(a.tg_id);
        } else if (status === 429) break; // Telegram asks us to slow down: the rest go next run
        // Anything else (Telegram down): try again next run.
    }
    return sent;
}

/** Turning off deletes everything kept about this person's trade alerts. */
export function tradeAlertsOff(db: DB, tgId: number) {
    return [db.prepare('DELETE FROM trade_alerts WHERE tg_id = ?').bind(tgId), db.prepare('DELETE FROM trade_alert_log WHERE tg_id = ?').bind(tgId)];
}

/** Daily: the log of a trade goes a week after its last alert, once the trade is over; settings of people who no
 *  longer have a confirmed wallet go too (there is nobody's trade to watch). */
export function tradeAlertsCleanup(db: DB, t: number) {
    return [
        db.prepare("DELETE FROM trade_alert_log WHERE at < ? AND address NOT IN (SELECT address FROM trades WHERE state = 'open')").bind(t - 7 * 86400),
        db.prepare('DELETE FROM trade_alert_log WHERE tg_id != 0 AND tg_id NOT IN (SELECT tg_id FROM users WHERE wallet IS NOT NULL)'),
        db.prepare('DELETE FROM trade_alerts WHERE tg_id NOT IN (SELECT tg_id FROM users WHERE wallet IS NOT NULL)'),
    ];
}
