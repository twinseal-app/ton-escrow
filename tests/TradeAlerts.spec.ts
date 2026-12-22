// Trade alerts (item 84): only for people who turned them on and confirmed a wallet; about genuine trades of that
// wallet only; each alert once; names only from confirmed items; no wallet in any message or in the alert tables.
// Fake keys, fake Telegram, a fake blockchain, a real SQLite database in memory.
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { Address, toNano, contractAddress } from '@ton/core';
import { createServer, cleanup, webhookSecret, Env, D1, D1Stmt } from '../chat-server/src/server';
import { ChainReads, NftInfo, SALE_CODE_HASH } from '../chat-server/src/chain';
import { Deploy, ListingReads, RUN_BUDGET } from '../chat-server/src/listings';
import { TG_USERNAMES, TG_NUMBERS } from '../app/src/telegramItems';
import { Sale, SaleState } from '../build/Marketplace/Marketplace_Sale';
import { Offer, OfferState } from '../build/Marketplace/Marketplace_Offer';
import { Deal, DealState } from '../build/Marketplace/Marketplace_Deal';
import { offerCodeHash } from '../chat-server/src/sales';
import { TRADE_CONFIRM, TRADE_STOP } from '../chat-server/src/tradeAlerts';

function d1(db: DatabaseSync): D1 {
    const stmt = (sql: string, args: any[] = []): D1Stmt => ({
        bind: (...a: unknown[]) => stmt(sql, a as any[]),
        first: async () => (db.prepare(sql).get(...args) as any) ?? null,
        all: async () => ({ results: db.prepare(sql).all(...args) as any[] }),
        run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
    });
    return {
        prepare: (sql) => stmt(sql),
        batch: async (stmts) => {
            db.exec('BEGIN');
            try { for (const s of stmts) await s.run(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
        },
    };
}

const BOT = '123456:FAKE-BOT-TOKEN-FOR-TESTS';
const ORIGIN = 'https://twinseal.pages.dev';
const addr = (b: string) => Address.parseRaw('0:' + b.repeat(32));
const REGISTRY = addr('11');
const OTHER_REGISTRY = addr('12');
const USERNAMES = Address.parse(TG_USERNAMES);
const NUMBERS = Address.parse(TG_NUMBERS);
const GIFTS = addr('24');
const NOT_ALLOWED = addr('25');
const SELLER = addr('33');

function initData(userId: number, authDate = Math.floor(Date.now() / 1000)): string {
    const fields: Record<string, string> = { auth_date: String(authDate), query_id: 'q' + userId, user: JSON.stringify({ id: userId, first_name: 'U' + userId }) };
    const check = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join('\n');
    const secret = createHmac('sha256', 'WebAppData').update(BOT).digest();
    const hash = createHmac('sha256', secret).update(check).digest('hex');
    return new URLSearchParams({ ...fields, hash }).toString();
}

// ---------- fake blockchain ----------
const nfts = new Map<string, NftInfo>();
const confirmed = new Set<string>();
const sales = new Map<string, SaleState>();
const names = new Map<string, string>();
const domainNames = new Map<string, string>();
const offers = new Map<string, OfferState>();
const deals = new Map<string, DealState>();
let history: Deploy[] = []; // older registry transactions, for the sales recap's look back
let deploys: Deploy[] = [];
let lt = 1000n;
const reads: string[] = [];
const fakeReads: ChainReads & ListingReads = {
    nftData: async (a) => { reads.push('nft'); return nfts.get(a.toRawString()) ?? null; },
    nftAddressByIndex: async (c, i) => {
        reads.push('index');
        for (const [raw, info] of nfts) if (info.collection?.equals(c) && info.index === i && confirmed.has(raw)) return Address.parseRaw(raw);
        return null;
    },
    codeHash: async () => { reads.push('code'); return null; },
    saleState: async (a) => { reads.push('sale'); return sales.get(a.toRawString()) ?? null; },
    dealState: async (a) => { reads.push('deal'); return deals.get(a.toRawString()) ?? null; },
    offerState: async (a) => { reads.push('offer'); return offers.get(a.toRawString()) ?? null; },
    registryPage: async (_r, before) => {
        reads.push('page');
        const older = [...history, ...deploys].filter((x) => !before || BigInt(x.lt) < BigInt(before.lt)).sort((a, b) => Number(BigInt(b.lt) - BigInt(a.lt))).slice(0, 50);
        const last = older[older.length - 1];
        return { deploys: older, last: last ? { lt: last.lt, hash: last.hash! } : null, count: older.length };
    },
    publicKey: async () => { reads.push('key'); return null; },
    registryDeploys: async () => { reads.push('registry'); return deploys.slice(-50).reverse(); },
    tokenName: async (a) => { reads.push('name'); return names.get(a.toRawString()) ?? null; },
    domainName: async (a) => { reads.push('domain'); return domainNames.get(a.toRawString()) ?? null; },
};

let nextIndex = 1n;
/** A listing deployed by the registry, as genuine as the real thing unless told otherwise. */
async function newListing(opts: {
    collection?: Address; price?: string; token?: string; active?: boolean; closed?: boolean; registry?: Address;
    confirm?: boolean; itemElsewhere?: boolean; fakeAddress?: boolean; seenAt?: number; domain?: string;
} = {}) {
    const index = nextIndex++;
    const nft = addr((Number(index) + 0x40).toString(16).padStart(2, '0'));
    const collection = opts.collection ?? USERNAMES;
    const registry = opts.registry ?? REGISTRY;
    const cfg = {
        $$type: 'SaleConfig' as const, seller: SELLER, nft, collection, price: toNano(opts.price ?? '10'),
        feeBps: 0n, royaltyBps: 0n, royaltyAddr: SELLER, feeWallet: SELLER, maxPrice: toNano('500'),
    };
    const init = await Sale.init(registry, index, cfg);
    const real = contractAddress(0, init);
    // A copy: our code with hand-made data, sitting at another address than the registry would derive.
    const sale = opts.fakeAddress ? addr('99') : real;
    const active = opts.active ?? true;
    sales.set(sale.toRawString(), { $$type: 'SaleState', registry, id: index, cfg, deployed: true, active, closed: opts.closed ?? false, nftTo: null, price: cfg.price });
    nfts.set(nft.toRawString(), { index, collection, owner: active && !opts.itemElsewhere ? sale : SELLER });
    if (opts.confirm ?? true) confirmed.add(nft.toRawString());
    if (opts.token) names.set(nft.toRawString(), opts.token);
    if (opts.domain) domainNames.set(nft.toRawString(), opts.domain);
    lt += 10n;
    deploys.push({ lt: lt.toString(), hash: 'h' + lt, now: opts.seenAt ?? Math.floor(Date.now() / 1000), address: real, codeHash: SALE_CODE_HASH, init });
    return { sale, nft, real };
}

// ---------- fake Telegram ----------
let tgStatus: (method: string, body: any) => number = () => 200;
const tgCalls: { method: string; body: any }[] = [];
let outside = 0;
const server = createServer((_env, hooks) => {
    // count every read the server really makes (the server's wrapper also counts them against its budget)
    const wrapped: any = {};
    for (const [k, f] of Object.entries(fakeReads)) wrapped[k] = (...a: any[]) => { outside++; return (f as any)(...a); };
    void hooks;
    return wrapped;
}, {
    fetch: async (url, init) => {
        outside++;
        const method = url.split('/').pop()!;
        const body = JSON.parse(String(init.body));
        tgCalls.push({ method, body });
        const status = tgStatus(method, body);
        const result = method === 'getWebhookInfo' ? { url: '' } : true;
        return new Response(JSON.stringify(status === 200 ? { ok: true, result } : { ok: false, error_code: status }), { status });
    },
});

let db: DatabaseSync;
let env: Env;
beforeEach(() => {
    db = new DatabaseSync(':memory:');
    db.exec(readFileSync(__dirname + '/../chat-server/schema.sql', 'utf8'));
    env = {
        DB: d1(db), BOT_TOKEN: BOT, MSG_KEY: Buffer.alloc(32, 7).toString('base64'), TON_NETWORK: 'mainnet',
        FRONTEND_DOMAIN: 'twinseal.pages.dev', FRONTEND_ORIGINS: ORIGIN, REGISTRY: REGISTRY.toString(),
        COLLECTIONS: [USERNAMES, NUMBERS, GIFTS].map((a) => a.toString()).join(','), BOT_USERNAME: 'TwinsealBot',
        PUBLIC_URL: 'https://chat.example',
    };
    deploys = [];
    history = [];
    tgCalls.length = 0;
    reads.length = 0;
    tgStatus = () => 200;
});

async function call(user: number | null, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const h: Record<string, string> = { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers };
    if (user !== null) h['X-Init-Data'] = initData(user);
    const res = await server.fetch(new Request('https://chat.example' + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
    return { status: res.status, data: (await res.json().catch(() => null)) as any };
}
const sendsTo = (user: number) => tgCalls.filter((c) => c.method === 'sendMessage' && c.body.chat_id === user);
async function tgUpdate(update: unknown, secret?: string) {
    const s = secret ?? await webhookSecret(BOT);
    const res = await server.fetch(new Request('https://chat.example/tg/webhook', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': s }, body: JSON.stringify(update),
    }), env);
    return res.status;
}

const BUYER = addr('44');
function sell(sale: Address, to: Address = BUYER) {
    const st = sales.get(sale.toRawString())!;
    st.closed = true; st.active = false; st.nftTo = to;
    nfts.get(st.cfg.nft.toRawString())!.owner = to;
}
async function newOffer(opts: { token?: string; price?: string; collection?: Address; buyer?: Address; expiry?: number; nft?: Address } = {}) {
    const index = nextIndex++;
    const nft = opts.nft ?? addr((Number(index) + 0x40).toString(16).padStart(2, '0'));
    const collection = opts.collection ?? USERNAMES;
    if (!opts.nft) { nfts.set(nft.toRawString(), { index, collection, owner: SELLER }); confirmed.add(nft.toRawString()); }
    if (opts.token) names.set(nft.toRawString(), opts.token);
    const cfg = { $$type: 'OfferConfig' as const, buyer: opts.buyer ?? BUYER, nft, collection, price: toNano(opts.price ?? '7'), feeBps: 0n, royaltyBps: 0n, royaltyAddr: SELLER, feeWallet: SELLER, expiry: BigInt(opts.expiry ?? Math.floor(Date.now() / 1000) + 3 * 86400) };
    const init = await Offer.init(REGISTRY, index, cfg);
    const a = contractAddress(0, init);
    offers.set(a.toRawString(), { $$type: 'OfferState', registry: REGISTRY, id: index, cfg, deployed: true, closed: false, nftTo: null });
    lt += 10n;
    deploys.push({ lt: lt.toString(), hash: 'h' + lt, now: Math.floor(Date.now() / 1000), address: a, codeHash: await offerCodeHash(), init });
    return a;
}
async function newDeal(opts: { token?: string; price?: string; expiry?: number } = {}) {
    const index = nextIndex++;
    const nft = addr((Number(index) + 0x40).toString(16).padStart(2, '0'));
    nfts.set(nft.toRawString(), { index, collection: USERNAMES, owner: SELLER });
    confirmed.add(nft.toRawString());
    if (opts.token) names.set(nft.toRawString(), opts.token);
    const cfg = { $$type: 'DealConfig' as const, seller: SELLER, buyer: BUYER, nft, collection: USERNAMES, price: toNano(opts.price ?? '3'), fee: 0n, royaltyBps: 0n, royaltyAddr: SELLER, feeWallet: SELLER, expiry: BigInt(opts.expiry ?? Math.floor(Date.now() / 1000) + 86400) };
    const init = await Deal.init(REGISTRY, index, cfg);
    const a = contractAddress(0, init);
    deals.set(a.toRawString(), { $$type: 'DealState', registry: REGISTRY, id: index, cfg, deployed: true, sellerDeposited: false, buyerCommitted: false, buyerPaid: false, closed: false, nftTo: null, buyerExtra: 0n } as any);
    lt += 10n;
    const { DEAL_CODE_HASH } = await import('../chat-server/src/chain');
    deploys.push({ lt: lt.toString(), hash: 'h' + lt, now: Math.floor(Date.now() / 1000), address: a, codeHash: DEAL_CODE_HASH, init });
    return a;
}

const NOW = () => Math.floor(Date.now() / 1000);
const deal = (a: Address) => deals.get(a.toRawString())! as any;
function link(user: number, wallet: Address) {
    db.prepare('INSERT INTO users (tg_id, wallet, linked_at, created_at) VALUES (?, ?, ?, ?)').run(user, wallet.toRawString(), NOW(), NOW());
}
const tradesOn = (user: number) => call(user, 'POST', '/api/trade-alerts', { on: true });
const count = (sql: string) => (db.prepare(sql).get() as any).n as number;
/** Seller = 1, buyer = 2, both listening; the scan's starting point is set. */
async function ready(t0: number) {
    link(1, SELLER); link(2, BUYER);
    await tradesOn(1); await tradesOn(2);
    await server.alertsRun(env, t0);
    tgCalls.length = 0;
}
const text = (user: number) => sendsTo(user).map((c) => c.body.text as string);

describe('trade alerts: turning on and off', () => {
    it('is off by default, needs a confirmed wallet, and sends a confirmation', async () => {
        expect((await call(1, 'GET', '/api/listing-alerts')).data).toMatchObject({ trades: false, wallet: null });
        const no = await tradesOn(1);
        expect([no.status, no.data.code]).toEqual([403, 'no-wallet']);
        expect(tgCalls).toHaveLength(0);
        link(1, SELLER);
        const r = await tradesOn(1);
        expect(r.data).toMatchObject({ trades: true, on: false, recap: false });
        expect(Address.parse(r.data.wallet).equals(SELLER)).toBe(true);
        expect(text(1)[0]).toBe(TRADE_CONFIRM);
        await tradesOn(1); // already on: no second confirmation
        expect(sendsTo(1)).toHaveLength(1);
    });

    it('saves nothing when the bot may not message the person, or when alerts are switched off', async () => {
        link(1, SELLER);
        tgStatus = () => 403;
        expect((await tradesOn(1)).status).toBe(409);
        tgStatus = () => 200;
        env.ALERTS = '0';
        expect((await tradesOn(1)).status).toBe(503);
        expect(count('SELECT COUNT(*) AS n FROM trade_alerts')).toBe(0);
        expect((await call(null, 'POST', '/api/trade-alerts', { on: true })).status).toBe(401);
        expect((await call(1, 'POST', '/api/trade-alerts', { on: 'yes' })).status).toBe(400);
    });

    it('the app, the Stop button and /stop each delete the setting and the log', async () => {
        const t0 = NOW(); await ready(t0);
        const stops = [
            () => call(1, 'POST', '/api/trade-alerts', { on: false }),
            () => tgUpdate({ callback_query: { id: 'c', from: { id: 1 }, data: TRADE_STOP } }),
            () => tgUpdate({ message: { chat: { id: 1, type: 'private' }, from: { id: 1 }, text: '/stop' } }),
        ];
        for (const [i, stop] of stops.entries()) {
            await tradesOn(1);
            const s = await newListing({ token: 'stop' + i });
            await server.alertsRun(env, t0 + (i * 2 + 1) * 3600);
            sell(s.sale);
            await server.alertsRun(env, t0 + (i * 2 + 2) * 3600);
            expect(count('SELECT COUNT(*) AS n FROM trade_alert_log WHERE tg_id = 1')).toBe(1);
            await stop();
            expect(count('SELECT (SELECT COUNT(*) FROM trade_alerts WHERE tg_id = 1) + (SELECT COUNT(*) FROM trade_alert_log WHERE tg_id = 1) AS n')).toBe(0);
        }
        expect(count('SELECT COUNT(*) AS n FROM trade_alerts')).toBe(1); // the buyer's stays
    });
});

describe('trade alerts: what is sent, to whom', () => {
    it('your item sold: once, to the seller only', async () => {
        const t0 = NOW(); await ready(t0);
        const s = await newListing({ token: 'soldname', price: '40' });
        const cancelled = await newListing({ token: 'cancelled' });
        await server.alertsRun(env, t0 + 900);
        expect(tgCalls).toHaveLength(0);
        sell(s.sale); sell(cancelled.sale, SELLER);
        for (let i = 2; i < 8; i++) await server.alertsRun(env, t0 + i * 900);
        expect(text(1)).toHaveLength(1);
        expect(text(1)[0]).toMatch(/^Sold: @soldname for 40 GRAM\./);
        expect(sendsTo(1)[0].body.reply_markup.inline_keyboard[0][0].url).toBe('https://t.me/TwinsealBot?startapp=trades');
        expect(text(2)).toHaveLength(0);
    });

    it('a new offer reaches the holder, also when the item sits in their open listing; the buyer hears when it is accepted', async () => {
        const t0 = NOW(); await ready(t0);
        const inWallet = await newOffer({ token: 'inwallet', price: '7' });
        const l = await newListing({ token: 'listed', price: '40' });
        await newOffer({ nft: l.nft, price: '30' });
        for (let i = 1; i < 6; i++) await server.alertsRun(env, t0 + i * 900);
        expect(text(1).map((x) => x.split('\n')[0]).sort()).toEqual(['New offer for @inwallet: 7 GRAM.', 'New offer for @listed: 30 GRAM.']);
        expect(text(1)[0]).toContain('It runs out in about 2 days');
        expect(text(2)).toHaveLength(0);
        const o = offers.get(inWallet.toRawString())!; o.closed = true; o.nftTo = BUYER;
        for (let i = 6; i < 12; i++) await server.alertsRun(env, t0 + i * 900);
        expect(text(2)).toHaveLength(1);
        expect(text(2)[0]).toMatch(/^Your offer was accepted: @inwallet for 7 GRAM/);
        expect(text(1)).toHaveLength(2); // the seller accepted it: nothing to tell
    });

    it('an offer on an item outside the allowed collections, or a copy, is never announced; its refund is, without a name', async () => {
        const t0 = NOW(); await ready(t0);
        await newOffer({ token: 'evil', collection: NOT_ALLOWED, expiry: t0 + 7200 });
        const copy = await newOffer({ token: 'copy', expiry: t0 + 7200 });
        confirmed.delete(offers.get(copy.toRawString())!.cfg.nft.toRawString());
        for (let i = 1; i < 8; i++) await server.alertsRun(env, t0 + i * 900);
        expect(tgCalls).toHaveLength(0);
        for (let i = 8; i < 14; i++) await server.alertsRun(env, t0 + i * 900);
        expect(text(1)).toHaveLength(0);
        expect(text(2)).toHaveLength(2);
        for (const x of text(2)) { expect(x).toMatch(/^Your offer for an item ran out/); expect(x).not.toMatch(/evil|copy/); }
    });

    it('private deal: lock, then pay, then done; each side only hears its own turn', async () => {
        const t0 = NOW(); await ready(t0);
        const a = await newDeal({ token: 'dealt', price: '3' });
        await server.alertsRun(env, t0 + 900);
        expect(tgCalls).toHaveLength(0); // the seller has just made it: nothing to tell anyone yet
        deal(a).buyerCommitted = true;
        await server.alertsRun(env, t0 + 1800);
        expect(text(1)[0]).toMatch(/^Your turn in a private deal: your buyer is ready\. Lock @dealt/);
        expect(sendsTo(1)[0].body.reply_markup.inline_keyboard[0][0].url).toBe('https://t.me/TwinsealBot?startapp=deal_' + a.toString());
        deal(a).sellerDeposited = true;
        await server.alertsRun(env, t0 + 2700);
        await server.alertsRun(env, t0 + 3600);
        expect(text(2)).toHaveLength(1);
        expect(text(2)[0]).toContain('@dealt is locked in and waits for your 3 GRAM');
        deal(a).closed = true; deal(a).nftTo = BUYER;
        await server.alertsRun(env, t0 + 4500);
        expect(text(1)).toHaveLength(2);
        expect(text(1)[1]).toMatch(/^Sold: @dealt for 3 GRAM/);
        expect(text(2)).toHaveLength(1);
    });

    it('refund ready: right after the deadline, and only to a side that gets something back (as in deal.tact)', async () => {
        const t0 = NOW(); await ready(t0);
        const x = t0 + 3000;
        const locked = await newDeal({ token: 'locked', expiry: x }); deal(locked).sellerDeposited = true;          // buyer put nothing in
        const paid = await newDeal({ token: 'paidonly', expiry: x }); deal(paid).buyerPaid = true;                  // seller never delivered: loses its 0.1
        const both = await newDeal({ token: 'committed', expiry: x }); deal(both).buyerCommitted = true;            // both get 0.1 back
        await newOffer({ token: 'offered', price: '9', expiry: x });
        for (let i = 1; i < 4; i++) await server.alertsRun(env, t0 + i * 900);
        const refunds = (u: number) => text(u).filter((s) => /deadline\. What|ran out/.test(s)).map((s) => /@\w+/.exec(s)![0]).sort();
        expect([refunds(1), refunds(2)]).toEqual([[], []]);
        for (let i = 4; i < 10; i++) await server.alertsRun(env, t0 + i * 900);
        expect(refunds(1)).toEqual(['@committed', '@locked']);
        expect(refunds(2)).toEqual(['@committed', '@offered', '@paidonly']);
    });

    it('a trade that is not ours is ignored', async () => {
        const t0 = NOW(); await ready(t0);
        const a = await newDeal({ token: 'fake' }); deal(a).registry = OTHER_REGISTRY; deal(a).sellerDeposited = true;
        for (let i = 1; i < 5; i++) await server.alertsRun(env, t0 + i * 900);
        expect(tgCalls).toHaveLength(0);
    });

    it('never shows or stores a wallet address', async () => {
        const t0 = NOW(); await ready(t0);
        const l = await newListing({ token: 'privacy' });
        const a = await newDeal({ token: 'privacydeal' }); deal(a).sellerDeposited = true;
        await newOffer({ token: 'privacyoffer' });
        for (let i = 1; i < 4; i++) await server.alertsRun(env, t0 + i * 900);
        sell(l.sale);
        await server.alertsRun(env, t0 + 4 * 900);
        expect(tgCalls.length).toBeGreaterThanOrEqual(3);
        const all = JSON.stringify(tgCalls) + JSON.stringify(db.prepare('SELECT * FROM trade_alert_log').all()) + JSON.stringify(db.prepare('SELECT * FROM trade_alerts').all());
        for (const w of [SELLER, BUYER]) for (const f of [w.toString(), w.toString({ bounceable: false }), w.toRawString(), w.toRawString().slice(2)]) expect(all).not.toContain(f);
        expect(all).not.toMatch(/\bTON\b/);
    });
});

describe('trade alerts: limits and failures', () => {
    it('Telegram down: the alert waits and goes out later, once; blocked bot: everything is deleted', async () => {
        const t0 = NOW(); await ready(t0);
        const s = await newListing({ token: 'later' });
        await server.alertsRun(env, t0 + 900);
        sell(s.sale);
        tgStatus = () => 500;
        await server.alertsRun(env, t0 + 1800);
        tgStatus = () => 200; tgCalls.length = 0;
        await server.alertsRun(env, t0 + 2700);
        await server.alertsRun(env, t0 + 3600);
        expect(text(1)).toHaveLength(1);
        const b = await newListing({ token: 'blocked' });
        await server.alertsRun(env, t0 + 4500);
        sell(b.sale); tgStatus = () => 403;
        await server.alertsRun(env, t0 + 5400);
        expect(count('SELECT (SELECT COUNT(*) FROM trade_alerts WHERE tg_id = 1) + (SELECT COUNT(*) FROM trade_alert_log WHERE tg_id = 1) AS n')).toBe(0);
    });

    it('an alert that could not go out for 6 hours is dropped, not sent stale', async () => {
        const t0 = NOW(); await ready(t0);
        const s = await newListing({ token: 'stale' });
        await server.alertsRun(env, t0 + 900);
        sell(s.sale); tgStatus = () => 500;
        await server.alertsRun(env, t0 + 1800);
        tgStatus = () => 200; tgCalls.length = 0;
        await server.alertsRun(env, t0 + 1800 + 6 * 3600);
        expect(text(1)).toHaveLength(0);
    });

    it('someone making many offers can cause at most 20 alerts a day; a sale still gets through', async () => {
        const t0 = NOW(); await ready(t0);
        const s = await newListing({ token: 'realsale' });
        for (let i = 0; i < 30; i++) await newOffer({ token: 'spam' + i });
        let i = 1;
        for (; i < 40; i++) { outside = 0; await server.alertsRun(env, t0 + i * 900); expect(outside).toBeLessThanOrEqual(RUN_BUDGET); }
        expect(text(1).filter((x) => x.startsWith('New offer'))).toHaveLength(20);
        sell(s.sale);
        for (; i < 50; i++) await server.alertsRun(env, t0 + i * 900);
        expect(text(1).filter((x) => x.startsWith('Sold'))).toHaveLength(1);
    });

    it('with nobody listening it makes no extra blockchain read', async () => {
        const t0 = NOW();
        await server.alertsRun(env, t0);
        await newOffer({ token: 'quiet' });
        reads.length = 0;
        await server.alertsRun(env, t0 + 900);
        expect(reads).toContain('offer');
        expect(reads).not.toContain('nft'); // the item's holder is not looked up
        expect(count('SELECT COUNT(*) AS n FROM trade_alert_log')).toBe(0);
    });

    it('clean-up: keeps the wallet link while alerts are on, forgets the log of finished trades and settings without a wallet', async () => {
        const t0 = NOW(); await ready(t0);
        const s = await newListing({ token: 'clean' });
        const open = await newDeal({ token: 'stillopen', expiry: t0 + 1000 }); deal(open).sellerDeposited = true;
        await server.alertsRun(env, t0 + 900);
        sell(s.sale);
        for (let i = 2; i < 5; i++) await server.alertsRun(env, t0 + i * 900);
        await cleanup(env, t0 + 8 * 86400);
        expect(db.prepare('SELECT DISTINCT address FROM trade_alert_log').all()).toEqual([{ address: open.toRawString() }]); // still open: remembered, so it is not sent again
        await cleanup(env, t0 + 400 * 86400);
        expect(count('SELECT COUNT(*) AS n FROM users')).toBe(2);
        db.prepare('UPDATE users SET wallet = NULL WHERE tg_id = 1').run();
        await cleanup(env, t0 + 400 * 86400);
        expect(count('SELECT COUNT(*) AS n FROM trade_alerts')).toBe(1);
    });
});

describe('trade alerts: app', () => {
    const src = (p: string) => readFileSync(__dirname + '/../app/src/' + p, 'utf8');
    it('the alert button opens My trades, and the privacy page explains what is kept', () => {
        expect(src('App.tsx')).toContain("startParam() === 'trades' ? 'trades'");
        const terms = src('ui/Terms.tsx');
        expect(terms).toContain('id="t-trade-alerts"');
        expect(terms).toContain('trade alerts are off.');
    });
});
