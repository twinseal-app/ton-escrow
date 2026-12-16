// PRIVATE until the next contract version is live on mainnet (Kave, 16 Dec 2026).
// Whole-system review, 13 Dec 2026 (found by Perplexity and Mistral in the 8-AI pass, part 1).
// An open trade holding someone else's copy of cfg.nft as a "stray": RetryDelivery used to clear
// strayFrom before the transfer was confirmed. If that transfer bounced while the trade was still
// open, bounced() recorded nothing, and the next CancelSale / DealClose sent the NFT to the trade's
// creator instead of its owner (Offer: stranded). Fix A: RetryDelivery's open-stray branch now sends
// a MARKED return (same as OwnershipAssigned), so a bounce puts the owner back on record.
import { Address, beginCell, Cell, toNano } from '@ton/core';
import { internal } from '@ton/sandbox';
import '@ton/test-utils';
import { Sale, storeRetryDelivery } from '../build/Marketplace/Marketplace_Sale';
import { Deal } from '../build/Marketplace/Marketplace_Deal';
import { Offer } from '../build/Marketplace/Marketplace_Offer';
import { setup, childOf, transferNft, Env } from './helpers';

const lock = (env: Env, locked: boolean) => env.nft.send(env.stranger.getSender(), { value: toNano('0.02') }, { $$type: 'SetLocked', locked });
const retryBody = () => beginCell().store(storeRetryDelivery({ $$type: 'RetryDelivery', queryId: 0n })).endCell();

type Trade = { address: Address; send: (via: any, args: { value: bigint }, msg: any) => Promise<any> };

// The attacker (stranger) opens a trade for an NFT they do not own; the real owner (seller) is talked into
// sending it there with a small forward amount, so the trade keeps it as a stray (owner recorded).
async function scamSale(env: Env) {
    const r = await env.market.send(env.stranger.getSender(), { value: toNano('0.1') }, {
        $$type: 'CreateSale', queryId: 1n, nft: env.nft.address, collection: env.collection.address, price: toNano('5'),
    });
    const sale = env.chain.openContract(Sale.fromAddress(childOf(r, env.market.address)));
    await transferNft(env.nft, env.seller, sale.address, toNano('0.01'));
    expect(await env.nft.getOwner()).toEqualAddress(sale.address);
    return sale;
}

async function scamDeal(env: Env) {
    const r = await env.market.send(env.stranger.getSender(), { value: toNano('0.1') + toNano('0.1') }, {
        $$type: 'CreateDeal', queryId: 3n, buyer: env.buyer.address, nft: env.nft.address,
        collection: env.collection.address, price: toNano('5'), durationHours: 24n,
    });
    const deal = env.chain.openContract(Deal.fromAddress(childOf(r, env.market.address)));
    await transferNft(env.nft, env.seller, deal.address, toNano('0.01'));
    expect(await env.nft.getOwner()).toEqualAddress(deal.address);
    return deal;
}

// An offer only keeps cfg.nft as a stray once it has expired (before that, receiving it = accepting).
async function expiredOfferWithStray(env: Env) {
    const r = await env.market.send(env.stranger.getSender(), { value: toNano('1') + toNano('0.2') }, {
        $$type: 'CreateOffer', queryId: 2n, nft: env.nft.address, collection: env.collection.address, price: toNano('1'), durationHours: 1n,
    });
    const offer = env.chain.openContract(Offer.fromAddress(childOf(r, env.market.address)));
    env.chain.now = env.chain.now! + 2 * 3600;
    await transferNft(env.nft, env.seller, offer.address, toNano('0.01'));
    expect(await env.nft.getOwner()).toEqualAddress(offer.address);
    return offer;
}

async function retry(env: Env, t: Trade, value = toNano('0.07')) {
    return t.send(env.stranger.getSender(), { value }, { $$type: 'RetryDelivery', queryId: 0n });
}

describe('stray NFT in an open trade: RetryDelivery that bounces keeps the owner on record', () => {
    let env: Env;
    beforeEach(async () => { env = await setup(); });

    it('Sale: retry bounces, lister cancels: the NFT never reaches the lister and goes back to its owner', async () => {
        const sale = await scamSale(env);
        await lock(env, true);
        const rr = await retry(env, sale);
        expect(rr.transactions).toHaveTransaction({ from: env.nft.address, to: sale.address, inMessageBounced: true });
        await lock(env, false);
        await sale.send(env.stranger.getSender(), { value: toNano('0.2') }, { $$type: 'CancelSale', queryId: 0n });
        // Owed to its owner (8-AI review F8: pulled, not pushed at the lister's cost).
        expect(await sale.getOwedTo()).toEqualAddress(env.seller.address);
        await retry(env, sale);
        expect(await env.nft.getOwner()).not.toEqualAddress(env.stranger.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        const st = await sale.getState();
        expect(st.closed).toBe(true);
        expect(st.nftTo).toBeNull();   // the listing's outcome: never sold, never back to the lister
    });

    it('Deal: retry bounces, creator closes: the NFT goes to its owner, not the creator', async () => {
        const deal = await scamDeal(env);
        await lock(env, true);
        await retry(env, deal);
        await lock(env, false);
        await deal.send(env.stranger.getSender(), { value: toNano('0.1') }, { $$type: 'DealClose', queryId: 0n });
        expect((await deal.getState()).closed).toBe(true);
        expect(await deal.getOwedTo()).toEqualAddress(env.seller.address);
        // Whoever pulls it, it can only go to the owner.
        await retry(env, deal);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    it('Offer (expired): retry bounces, offer closed: the NFT is not stranded, it goes back to its owner', async () => {
        const offer = await expiredOfferWithStray(env);
        await lock(env, true);
        await retry(env, offer);
        await lock(env, false);
        await offer.send(env.stranger.getSender(), { value: toNano('0.05') }, { $$type: 'CloseOffer', queryId: 0n });
        expect((await offer.getState()).closed).toBe(true);
        expect(await offer.getOwedTo()).toEqualAddress(env.seller.address);
        await retry(env, offer);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    for (const kind of ['Sale', 'Deal', 'Offer'] as const) {
        const make = (e: Env): Promise<Trade> => (kind === 'Sale' ? scamSale(e) : kind === 'Deal' ? scamDeal(e) : expiredOfferWithStray(e));

        it(`${kind}: two bounced retries, then a working retry returns the NFT to its owner`, async () => {
            const t = await make(env);
            await lock(env, true);
            await retry(env, t);
            await retry(env, t);   // still recorded after the first bounce, so it can be tried again
            await lock(env, false);
            const r = await retry(env, t);
            expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
            // The NFT's receipt clears the pending return and the gas change goes to the owner.
            expect(r.transactions).toHaveTransaction({ from: t.address, to: env.seller.address, success: true });
            // Nothing left: a further retry is refused as "nothing to deliver", not "return in progress".
            const again = await retry(env, t);
            expect(again.transactions).toHaveTransaction({ to: t.address, success: false });
            expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        });

        it(`${kind}: RetryDelivery with the minimum gas (0.07) completes the return`, async () => {
            const t = await make(env);
            await retry(env, t, toNano('0.07'));
            expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        });

        it(`${kind}: below the minimum gas, RetryDelivery is refused and the record is kept`, async () => {
            const t = await make(env);
            const r = await retry(env, t, toNano('0.06'));
            expect(r.transactions).toHaveTransaction({ to: t.address, success: false });
            expect(await env.nft.getOwner()).toEqualAddress(t.address);
            await retry(env, t);
            expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        });

        it(`${kind}: while a retry is in flight, a second RetryDelivery is refused`, async () => {
            const t = await make(env);
            await lock(env, true);
            const it1 = await env.chain.sendMessageIter(internal({ from: env.stranger.address, to: t.address, value: toNano('0.07'), body: retryBody() }), { allowParallel: true });
            const first = await it1.next();   // only the trade's own transaction: the transfer is now in flight
            expect(first.done).toBe(false);
            const second = await retry(env, t);
            expect(second.transactions).toHaveTransaction({ to: t.address, success: false });
            for await (const _ of it1) { /* let the transfer bounce */ }
            await lock(env, false);
            await retry(env, t);
            expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        });
    }

    it('Sale: lister cancels while a retry is in flight and it then bounces: NFT recorded for its owner', async () => {
        const sale = await scamSale(env);
        await lock(env, true);
        const it1 = await env.chain.sendMessageIter(internal({ from: env.stranger.address, to: sale.address, value: toNano('0.07'), body: retryBody() }), { allowParallel: true });
        await it1.next();
        await sale.send(env.stranger.getSender(), { value: toNano('0.2') }, { $$type: 'CancelSale', queryId: 0n });
        expect((await sale.getState()).closed).toBe(true);
        expect(await sale.getOwedTo()).toBeNull();   // cancel did not touch the NFT
        for await (const _ of it1) { /* bounce arrives after the cancel */ }
        expect(await sale.getOwedTo()).toEqualAddress(env.seller.address);
        await lock(env, false);
        await retry(env, sale);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    it('Deal: creator closes while a retry is in flight and it then bounces: NFT recorded for its owner', async () => {
        const deal = await scamDeal(env);
        await lock(env, true);
        const it1 = await env.chain.sendMessageIter(internal({ from: env.stranger.address, to: deal.address, value: toNano('0.07'), body: retryBody() }), { allowParallel: true });
        await it1.next();
        await deal.send(env.stranger.getSender(), { value: toNano('0.1') }, { $$type: 'DealClose', queryId: 0n });
        // While the return is unresolved, nobody can pull the NFT, not even to the recorded address.
        const blocked = await retry(env, deal);
        expect(blocked.transactions).toHaveTransaction({ to: deal.address, success: false });
        for await (const _ of it1) { /* bounce */ }
        expect(await deal.getOwedTo()).toEqualAddress(env.seller.address);
        await lock(env, false);
        await retry(env, deal);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    it('each retry uses a new marked return number, so a late receipt or bounce of an older one is never taken for the current one', async () => {
        const sale = await scamSale(env);
        // Two returns in a row carry different marked queryIds (tag in the high 32 bits).
        await lock(env, true);
        const r1 = await retry(env, sale);
        const r2 = await retry(env, sale);
        const q = (r: any) => {
            for (const t of r.transactions) {
                const m = t.inMessage;
                if (m?.info.type === 'internal' && m.info.dest.equals(env.nft.address) && m.info.src.equals(sale.address)) {
                    const s = (m.body as Cell).beginParse(); s.loadUint(32); return s.loadUintBig(64);
                }
            }
            throw new Error('no transfer');
        };
        expect(q(r1) >> 32n).toBe(0x7265746en);
        expect(q(r2)).toBe(q(r1) + 1n);
    });
});
