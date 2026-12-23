// Listing many usernames or numbers in one go (item 87, 23 Dec 2026): the rules, kept apart from the screen so
// they can be tested. Listing an item takes two wallet messages (create the listing, then lock the item in it).
// A wallet can sign several messages in one approval, so all creates go first, in batches, then all locks.
import { Address } from '@ton/core';

/** Most messages asked for in one approval. The common wallet version (v4) takes 4; a sheet with more items than
 *  this is also hard to check by eye, so wallets that accept more still get 4. */
export const BATCH_MAX = 4;

/** How many messages this wallet says it accepts in one approval, never above BATCH_MAX. A wallet that does not
 *  say gets one at a time. */
export function batchSize(features: readonly unknown[] | undefined): number {
    for (const f of features ?? []) {
        const x = f as { name?: unknown; maxMessages?: unknown } | null;
        if (x && typeof x === 'object' && x.name === 'SendTransaction' && typeof x.maxMessages === 'number' && x.maxMessages >= 1) return Math.min(BATCH_MAX, Math.floor(x.maxMessages));
    }
    return 1;
}

export const approvals = (count: number, size: number) => Math.ceil(count / Math.max(1, size));

/** "@Name", "name" and "+888 0720 3163", "88807203163" are the same item. */
export const nameKey = (s: string) => s.trim().toLowerCase().replace(/^[@+]/, '').replace(/ /g, '');

export type ParsedLine = { line: string; name: string; price: string };
/**
 * Reads a pasted list, one item per line: a name and a price, in any of the usual shapes
 * ("@name 488", "name - 488 GRAM", "12. name: 488", "12 name - 488 GRAM"). Nothing is guessed: a line that is
 * not clearly one name and one price is returned in `bad`.
 */
export function parseBulkText(text: string): { rows: ParsedLine[]; bad: string[] } {
    const rows: ParsedLine[] = [], bad: string[] = [];
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
        // The price is the last number on the line, after a space or a separator.
        const m = /^(.+?)(?:\s*[:=,;\t]\s*|\s+[-–—]\s*|\s+)(\d+(?:\.\d+)?|\.\d+)\s*(?:gram)?$/i.exec(line);
        let name = m ? m[1].trim() : '';
        // A list number in front ("12. name", "12) name", "12 name"), only if a username follows it.
        name = name.replace(/^\d{1,4}(?:[.)]\s*|\s+)(?=@?[a-z])/i, '').trim();
        const okName = /^@?[a-z][a-z0-9_]{2,31}$/i.test(name) || /^\+?888[\d ]{4,14}$/.test(name);
        if (m && okName) rows.push({ line, name, price: m[2] }); else bad.push(line);
    }
    return { rows, bad };
}

export type Pick = { nft: string; name: string; price: string };
/** Puts a pasted list onto the items this wallet can list. A name that appears twice with different prices, or that
 *  can't be listed here, is reported and left out. */
export function matchList(rows: ParsedLine[], own: { nft: string; name: string }[]): { picks: Pick[]; missing: string[]; conflicting: string[] } {
    const by = new Map(own.map((o) => [nameKey(o.name), o]));
    const picks = new Map<string, Pick>();
    const missing: string[] = [], conflict = new Map<string, string>();
    for (const r of rows) {
        const o = by.get(nameKey(r.name));
        if (!o) { missing.push(r.name); continue; }
        const had = picks.get(o.nft);
        if (had && Number(had.price) !== Number(r.price)) { conflict.set(o.nft, o.name); continue; }
        picks.set(o.nft, { nft: o.nft, name: o.name, price: r.price });
    }
    for (const k of conflict.keys()) picks.delete(k);
    return { picks: [...picks.values()], missing, conflicting: [...conflict.values()] };
}

/** The parts of a listing these rules read. */
export type SaleLike = { address: Address; seller: Address; nft: Address; price: bigint; active: boolean; closed: boolean; current: boolean };
export type Row = { nft: string; name: string; price: bigint };
export type RowState = { state: 'todo' } | { state: 'created'; sale: Address } | { state: 'live'; sale: Address }
    /** Something that needs the owner's eye: two open listings of one item, another price, or the older contract version. */
    | { state: 'conflict'; why: string };

/** Where one item stands, read only from the listings on the chain. */
export function rowState(r: Row, me: Address, sales: SaleLike[]): RowState {
    const open = sales.filter((s) => !s.closed && s.seller.equals(me) && s.nft.equals(Address.parse(r.nft)));
    if (!open.length) return { state: 'todo' };
    if (open.length > 1) return { state: 'conflict', why: 'It has more than one open listing. Cancel the extra one under My trades.' };
    const s = open[0];
    if (!s.current) return { state: 'conflict', why: "It has a listing on Twinseal's older version. Cancel that one under My trades first." };
    if (s.price !== r.price) return { state: 'conflict', why: 'It already has a listing at another price. See My trades.' };
    return s.active ? { state: 'live', sale: s.address } : { state: 'created', sale: s.address };
}

/** What a listing says right now, read just before an item is sent to it. */
export type FreshSale = { registry: Address; seller: Address; nft: Address; price: bigint; deployed: boolean; active: boolean; closed: boolean;
    strayFrom: Address | null; returningTo: Address | null; nftRescued: boolean; genuine: boolean };
/** Why an item must NOT be sent into this listing, or null if every check passes. */
export function lockRefusal(r: Row, me: Address, registry: Address, s: FreshSale | null): string | null {
    if (!s) return `Couldn't read the listing for ${r.name}.`;
    if (!s.genuine || !s.deployed || !s.registry.equals(registry)) return `The listing for ${r.name} is not a current Twinseal listing.`;
    if (!s.seller.equals(me)) return `The listing for ${r.name} belongs to another wallet.`;
    if (!s.nft.equals(Address.parse(r.nft))) return `The listing found for ${r.name} is for another item.`;
    if (s.price !== r.price) return `The listing for ${r.name} has another price now.`;
    if (s.closed) return `The listing for ${r.name} is closed.`;
    if (s.active) return `${r.name} is already live.`;
    if (s.strayFrom || s.returningTo || s.nftRescued) return `The listing for ${r.name} needs attention first. See My trades.`;
    return null;
}

// ---------- keeping the plan while the wallet app is open ----------
/** `until`: a request the wallet may have signed. The item is not asked for again before this time (unix seconds)
 *  unless the network answered: the wallet's own deadline plus a margin, so nothing is ever sent twice. */
export type Hold = { phase: 'create' | 'lock'; until: number };
export type Plan = { me: string; rows: Row[]; holds: Record<string, Hold> };

export function encodePlan(p: Plan): string {
    return JSON.stringify({ v: 1, me: p.me, rows: p.rows.map((r) => ({ ...r, price: r.price.toString() })), holds: p.holds });
}
/** A saved plan, or null if it is unreadable or belongs to another wallet. */
export function decodePlan(text: string | null, me: string): Plan | null {
    try {
        const j = JSON.parse(text ?? '');
        if (j?.v !== 1 || !Address.parse(j.me).equals(Address.parse(me)) || !Array.isArray(j.rows) || !j.rows.length || j.rows.length > 500) return null;
        const rows: Row[] = j.rows.map((r: any) => {
            if (typeof r.name !== 'string' || r.name.length > 80 || !/^\d{1,20}$/.test(r.price)) throw new Error('bad row');
            return { nft: Address.parse(r.nft).toString(), name: r.name, price: BigInt(r.price) };
        });
        const holds: Record<string, Hold> = {};
        for (const [k, h] of Object.entries((j.holds ?? {}) as Record<string, any>)) {
            if ((h?.phase === 'create' || h?.phase === 'lock') && Number.isFinite(h.until)) holds[k] = { phase: h.phase, until: h.until };
        }
        return { me, rows, holds };
    } catch { return null; }
}

/** True while an item must not be asked for again. A hold ends when the chain shows the step is done, or in time. */
export function isHeld(h: Hold | undefined, st: RowState, nowSec: number): boolean {
    if (!h) return false;
    if (h.phase === 'create' ? st.state !== 'todo' : st.state !== 'created') return false;
    return nowSec < h.until;
}

/** The next batch: all creates first, then all locks, so each approval holds one kind of step. */
export function nextBatch(rows: Row[], states: RowState[], holds: Record<string, Hold>, skipped: ReadonlySet<string>, size: number, nowSec: number): { phase: 'create' | 'lock'; rows: Row[] } | null {
    // One wallet request at a time. A wallet numbers its requests, so a second one signed before the first is on the
    // network would get the same number and one of the two would be dropped.
    if (rows.some((r, i) => isHeld(holds[r.nft], states[i], nowSec))) return null;
    const free = (want: 'todo' | 'created') => rows.filter((r, i) => states[i].state === want && !skipped.has(r.nft));
    const create = free('todo');
    if (create.length) return { phase: 'create', rows: create.slice(0, size) };
    const lock = free('created');
    return lock.length ? { phase: 'lock', rows: lock.slice(0, size) } : null;
}
