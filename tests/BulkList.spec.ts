// Listing many usernames at once (item 87): the rules in app/src/bulkList.ts, and a sandbox run of the two batches.
import { Address, SendMode, beginCell, internal, toNano } from '@ton/core';
import '@ton/test-utils';
import { readFileSync } from 'fs';
import { setup, deployNft } from './helpers';
import { Sale } from '../build/Marketplace/Marketplace_Sale';
import { storeCreateSale } from '../build/Marketplace/Marketplace_Marketplace';
import { storeNftTransfer } from '../build/Marketplace/Marketplace_Sale';
import { BATCH_MAX, FreshSale, Row, SaleLike, approvals, batchSize, decodePlan, encodePlan, isHeld, lockRefusal, matchList, nextBatch, parseBulkText, rowState } from '../app/src/bulkList';

const A = (n: number) => new Address(0, Buffer.alloc(32, n));
const me = A(1), other = A(2), reg = A(3);
const row = (n: number, price = 488n): Row => ({ nft: A(n).toString(), name: `@item${n}`, price });
const sale = (n: number, x: Partial<SaleLike> = {}): SaleLike => ({ address: A(100 + n), seller: me, nft: A(n), price: 488n, active: false, closed: false, current: true, ...x });

describe('reading a pasted list', () => {
    it('reads the usual shapes, with and without a list number', () => {
        const { rows, bad } = parseBulkText('1 alumniventuresgroup - 488 GRAM\n2. @automobileai: 488\n12) teaoutlet 0.5\n@web30_username_for_sale - 288888 GRAM\nsgdetf,488\n\n+888 0720 3163 - 300 gram');
        expect(bad).toEqual([]);
        expect(rows.map((r) => [r.name, r.price])).toEqual([['alumniventuresgroup', '488'], ['@automobileai', '488'], ['teaoutlet', '0.5'], ['@web30_username_for_sale', '288888'], ['sgdetf', '488'], ['+888 0720 3163', '300']]);
    });
    it('never guesses: unclear lines are handed back', () => {
        for (const l of ['teaoutlet', 'teaoutlet - 1,288', 'teaoutlet - 1 288', '488', 'teaoutlet - 488 TON', 'teaoutlet - -5', 'tea outlet 5', 'teaoutlet 4e2']) expect(parseBulkText(l)).toEqual({ rows: [], bad: [l] });
    });
    it('matches only items in the wallet, and drops a name given two prices', () => {
        const own = [{ nft: 'a', name: '@TeaOutlet' }, { nft: 'b', name: '+888 0720 3163' }, { nft: 'c', name: '@sgdetf' }];
        const m = matchList(parseBulkText('teaoutlet 488\n+88807203163 300\nsgdetf 1\nsgdetf 2\nsgdetf 1\nnotmine 5').rows, own);
        expect(m.picks.map((p) => [p.nft, p.price])).toEqual([['a', '488'], ['b', '300']]);
        expect(m.missing).toEqual(['notmine']);
        expect(m.conflicting).toEqual(['@sgdetf']);
    });
});

describe('batches', () => {
    it("uses what the wallet accepts, never more than 4, and one at a time if it doesn't say", () => {
        expect(BATCH_MAX).toBe(4);
        expect(batchSize(['SendTransaction', { name: 'SendTransaction', maxMessages: 4 }])).toBe(4);
        expect(batchSize([{ name: 'SendTransaction', maxMessages: 255 }])).toBe(4);
        expect(batchSize([{ name: 'SendTransaction', maxMessages: 2 }])).toBe(2);
        expect(batchSize(['SendTransaction'])).toBe(1);
        expect(batchSize([{ name: 'SendTransaction', maxMessages: 0 }])).toBe(1);
        expect(batchSize(undefined)).toBe(1);
        expect(approvals(33, 4) * 2).toBe(18);
    });
    it('creates every listing first, then locks', () => {
        const rows = [10, 11, 12, 13, 14].map((n) => row(n));
        const st = (sales: SaleLike[]) => rows.map((r) => rowState(r, me, sales));
        expect(nextBatch(rows, st([]), {}, new Set(), 4, 0)).toEqual({ phase: 'create', rows: rows.slice(0, 4) });
        const four = [10, 11, 12, 13].map((n) => sale(n));
        expect(nextBatch(rows, st(four), {}, new Set(), 4, 0)).toEqual({ phase: 'create', rows: rows.slice(4) });
        // the last create is on its way: wait for it instead of asking again or locking a short batch
        expect(nextBatch(rows, st(four), { [rows[4].nft]: { phase: 'create', until: 100 } }, new Set(), 4, 50)).toBeNull();
        // the first batch is still on its way: never a second wallet request on top of it
        expect(nextBatch(rows, st([]), { [rows[0].nft]: { phase: 'create', until: 100 } }, new Set(), 4, 50)).toBeNull();
        expect(nextBatch(rows, st([...four, sale(14)]), {}, new Set(), 4, 0)).toEqual({ phase: 'lock', rows: rows.slice(0, 4) });
        expect(nextBatch(rows, st([...four, sale(14)].map((s) => ({ ...s, active: true }))), {}, new Set(), 4, 0)).toBeNull();
        expect(nextBatch(rows, st(four), {}, new Set([rows[4].nft]), 4, 0)?.phase).toBe('lock');
    });
    it('never asks twice while a request may still arrive, and lets go once the chain answers or time is up', () => {
        const h = { phase: 'create' as const, until: 100 };
        expect(isHeld(h, { state: 'todo' }, 99)).toBe(true);
        expect(isHeld(h, { state: 'todo' }, 100)).toBe(false);
        expect(isHeld(h, { state: 'created', sale: A(9) }, 1)).toBe(false);
        expect(isHeld({ phase: 'lock', until: 100 }, { state: 'created', sale: A(9) }, 1)).toBe(true);
        expect(isHeld({ phase: 'lock', until: 100 }, { state: 'live', sale: A(9) }, 1)).toBe(false);
    });
});

describe('where an item stands comes from the chain', () => {
    it('ignores other sellers, other items and closed listings', () => {
        expect(rowState(row(10), me, [sale(10, { seller: other }), sale(11), sale(10, { closed: true })])).toEqual({ state: 'todo' });
        const s1 = sale(10), s2 = sale(10, { active: true });
        expect(rowState(row(10), me, [s1])).toEqual({ state: 'created', sale: s1.address });
        expect(rowState(row(10), me, [s2])).toEqual({ state: 'live', sale: s2.address });
    });
    it('stops at anything unclear: two listings, another price, the older version', () => {
        expect(rowState(row(10), me, [sale(10), sale(10, { address: A(99) })]).state).toBe('conflict');
        expect(rowState(row(10), me, [sale(10, { price: 1n })]).state).toBe('conflict');
        expect(rowState(row(10), me, [sale(10, { current: false })]).state).toBe('conflict');
    });
    it('an item is only sent into a genuine, open, clean listing of its own at the agreed price', () => {
        const ok: FreshSale = { registry: reg, seller: me, nft: A(10), price: 488n, deployed: true, active: false, closed: false, strayFrom: null, returningTo: null, nftRescued: false, genuine: true };
        expect(lockRefusal(row(10), me, reg, ok)).toBeNull();
        const bad: Partial<FreshSale>[] = [{ registry: other }, { seller: other }, { nft: A(11) }, { price: 487n }, { deployed: false }, { active: true }, { closed: true }, { strayFrom: other }, { returningTo: other }, { nftRescued: true }, { genuine: false }];
        for (const b of bad) expect(lockRefusal(row(10), me, reg, { ...ok, ...b })).toEqual(expect.any(String));
        expect(lockRefusal(row(10), me, reg, null)).toEqual(expect.any(String));
    });
});

describe('the saved plan', () => {
    const p = { me: me.toString(), rows: [row(10), row(11, 5n)], holds: { [A(10).toString()]: { phase: 'create' as const, until: 5 } } };
    it('comes back whole for the same wallet only', () => {
        expect(decodePlan(encodePlan(p), me.toString())).toEqual(p);
        expect(decodePlan(encodePlan(p), other.toString())).toBeNull();
    });
    it('refuses damaged data', () => {
        for (const t of [null, '', '{}', '{"v":1}', encodePlan(p).replace('"5"', '"-5"'), encodePlan(p).replace(A(11).toString(), 'nope')]) expect(decodePlan(t, me.toString())).toBeNull();
    });
});

describe('on the contracts (sandbox)', () => {
    it('4 creates in one approval, then 4 locks in one approval: all 4 live, at their prices', async () => {
        const e = await setup();
        const nfts = [e.nft, await deployNft(e.chain, e.seller), await deployNft(e.chain, e.seller), await deployNft(e.chain, e.seller)];
        const prices = [488n, 100n, 250n, 1n].map((x) => x * toNano(1));
        // One wallet request with 4 messages, all with the same query id, as the app sends them.
        const r1 = await e.seller.sendMessages(nfts.map((n, i) => internal({ to: e.market.address, value: toNano('0.1'), bounce: true,
            body: beginCell().store(storeCreateSale({ $$type: 'CreateSale', queryId: 7n, nft: n.address, collection: e.collection.address, price: prices[i] })).endCell() })), SendMode.PAY_GAS_SEPARATELY);
        const kids: Address[] = r1.transactions.flatMap((t) => t.inMessage?.info.type === 'internal' && t.inMessage.info.src.equals(e.market.address) && t.inMessage.init ? [t.inMessage.info.dest] : []);
        expect(kids).toHaveLength(4);
        const listings = await Promise.all(kids.map(async (a) => ({ a, s: await e.chain.openContract(Sale.fromAddress(a)).getState() })));
        const to = nfts.map((n, i) => listings.find((l) => l.s.cfg.nft.equals(n.address) && l.s.price === prices[i] && l.s.cfg.seller.equals(e.seller.address))!.a);
        await e.seller.sendMessages(nfts.map((n, i) => internal({ to: n.address, value: toNano('0.15'), bounce: true,
            body: beginCell().store(storeNftTransfer({ $$type: 'NftTransfer', queryId: 8n, newOwner: to[i], responseDestination: e.seller.address, customPayload: null, forwardAmount: toNano('0.05'), forwardPayload: beginCell().storeUint(0, 1).endCell().asSlice() })).endCell() })), SendMode.PAY_GAS_SEPARATELY);
        for (let i = 0; i < 4; i++) {
            const s = await e.chain.openContract(Sale.fromAddress(to[i])).getState();
            expect([s.active, s.closed, s.price]).toEqual([true, false, prices[i]]);
        }
    });
});

describe('the screen keeps the safety steps', () => {
    const ui = readFileSync('app/src/ui/BulkSell.tsx', 'utf8'), chain = readFileSync('app/src/chain.ts', 'utf8');
    it('saves the hold before the wallet opens, and checks the connected wallet', () => {
        const go = ui.slice(ui.indexOf('const go = async'), ui.indexOf('const label ='));
        expect(go.indexOf('until: at + HOLD')).toBeGreaterThan(0);
        expect(go.indexOf('until: at + HOLD')).toBeLessThan(go.indexOf('tc.sendTransaction('));
        expect(go).toContain('Address.parse(acc).equals(meA)');
        expect(go).toContain('if (TEST_COPY)');
        expect(ui).toMatch(/const HOLD = 330;/);
    });
    it('reads each listing and item again right before locking, and checks the collection', () => {
        const lock = chain.slice(chain.indexOf('export async function bulkLockMsgs'));
        expect(lock.indexOf('lockRefusal(')).toBeLessThan(lock.indexOf('txNftTo('));
        expect(lock.indexOf('bulkItemCheck(')).toBeLessThan(lock.indexOf('txNftTo('));
        expect(chain).toMatch(/bulkItemCheck[\s\S]*?owner\.equals\(me\)[\s\S]*?nftBelongsTo/);
    });
});
