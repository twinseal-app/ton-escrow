// PRIVATE until the next contract version is live (Kave, 16 Dec 2026).
// Fixes agreed in the 8-AI line-by-line review of the stray-item fix (round 1, F1-F13).
import { beginCell, toNano } from '@ton/core';
import { internal, Blockchain } from '@ton/sandbox';
import '@ton/test-utils';
import { storeNftTransfer, TestNft } from '../build/TestNft/TestNft_TestNft';
import { Deal } from '../build/Marketplace/Marketplace_Deal';
import { Sale } from '../build/Marketplace/Marketplace_Sale';
import { Marketplace } from '../build/Marketplace/Marketplace_Marketplace';
import { setup, createSale, createDeal, createOffer, transferNft, deployNft, Env, TRADE_GAS } from './helpers';

const giveToStranger = (env: Env) => env.nft.send(env.seller.getSender(), { value: toNano('0.1') }, {
    $$type: 'NftTransfer', queryId: 0n, newOwner: env.stranger.address, responseDestination: env.stranger.address,
    customPayload: null, forwardAmount: 0n, forwardPayload: beginCell().storeUint(0, 1).asSlice(),
});
const lockAfterNext = (env: Env) => env.nft.send(env.stranger.getSender(), { value: toNano('0.02') }, { $$type: 'LockAfterNextTransfer' });
const unlock = (env: Env) => env.nft.send(env.stranger.getSender(), { value: toNano('0.02') }, { $$type: 'SetLocked', locked: false });
const rescue = (env: Env, target: any, nft: any, to: any, value = toNano('0.1')) =>
    env.market.send(env.owner.getSender(), { value }, { $$type: 'RescueStrayVia', target, queryId: 0n, nft, to });
const comments = (r: any, from: any, to: any) => r.transactions.filter((t: any) =>
    t.inMessage?.info?.src?.equals?.(from) && t.inMessage.info.dest.equals(to));

describe('8-AI review fixes (F1-F13)', () => {
    let env: Env;
    beforeEach(async () => { env = await setup(); });

    it('F1: a masterchain wallet cannot buy (it could never receive the NFT)', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        const mc = await env.chain.treasury('mc', { workchain: -1 });
        const r = await sale.send(mc.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        expect(r.transactions).toHaveTransaction({ to: sale.address, success: false });
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);
        expect((await sale.getState()).active).toBe(true);
    });

    it('F4: a refused RescueStray on a sold listing gives the old buyer nothing', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        await sale.send(env.buyer.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
        // The admin mistakenly rescues cfg.nft from the (closed, owes nobody) sale: the NFT refuses.
        const r = await rescue(env, sale.address, env.nft.address, env.owner.address);
        expect(r.transactions).toHaveTransaction({ from: env.nft.address, to: sale.address, inMessageBounced: true });
        expect(r.transactions).not.toHaveTransaction({ from: sale.address, to: env.buyer.address });
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
    });

    it('F5: an open trade passes a refused return\'s own gas to the NFT\'s owner, not the seller', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await giveToStranger(env);
        await lockAfterNext(env);
        const r = await transferNft(env.nft, env.stranger, sale.address, toNano('0.05'));
        expect(r.transactions).toHaveTransaction({ from: env.nft.address, to: sale.address, inMessageBounced: true });
        expect(r.transactions).toHaveTransaction({ from: sale.address, to: env.stranger.address, success: true });
        expect(await sale.getStrayFrom()).toEqualAddress(env.stranger.address);
        expect(await sale.getReturningTo()).toBeNull();
    });

    it('F6: a foreign NFT sent silently to an OPEN listing can be rescued at once; cfg.nft cannot', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);             // live listing
        const other = await deployNft(env.chain, env.stranger);
        await transferNft(other, env.stranger, sale.address, 0n);          // silent, no notification
        expect(await other.getOwner()).toEqualAddress(sale.address);
        await rescue(env, sale.address, env.nft.address, env.owner.address);
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);     // the listed NFT stays
        await rescue(env, sale.address, other.address, env.stranger.address);
        expect(await other.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('F6/F7: a rescue with too little TON, or to/at a masterchain address, is refused', async () => {
        const sale = (await createSale(env, toNano('5'))).sale;
        const other = await deployNft(env.chain, env.stranger);
        await transferNft(other, env.stranger, sale.address, 0n);
        const low = await rescue(env, sale.address, other.address, env.stranger.address, toNano('0.05'));
        expect(low.transactions).toHaveTransaction({ to: env.market.address, success: false });
        const mc = await env.chain.treasury('mc', { workchain: -1 });
        const bad = await rescue(env, mc.address, other.address, env.stranger.address);
        expect(bad.transactions).toHaveTransaction({ to: env.market.address, success: false });
        expect(await other.getOwner()).toEqualAddress(sale.address);
        const ok = await rescue(env, sale.address, other.address, env.stranger.address);
        expect(ok.externals.length).toBeGreaterThan(0);                     // RescueRequested log
        expect(await other.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('F8: cancelling a never-active listing with a recorded stray sends nothing at the seller\'s cost', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await giveToStranger(env);
        await transferNft(env.nft, env.stranger, sale.address, toNano('0.01'));   // too little to return: kept
        expect(await sale.getStrayFrom()).toEqualAddress(env.stranger.address);
        const r = await sale.send(env.seller.getSender(), { value: toNano('0.05') }, { $$type: 'CancelSale', queryId: 0n });
        expect(r.transactions).toHaveTransaction({ to: sale.address, success: true });
        expect(r.transactions).not.toHaveTransaction({ from: sale.address, to: env.nft.address });
        expect(await sale.getOwedTo()).toEqualAddress(env.stranger.address);
        expect(await sale.getStrayFrom()).toBeNull();
        await sale.send(env.stranger.getSender(), { value: toNano('0.1') }, { $$type: 'RetryDelivery', queryId: 0n });
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('R5: a deal closed while a return is in flight still records the owner when that return bounces', async () => {
        const { deal } = await createDeal(env, toNano('5'));
        await giveToStranger(env);
        await lockAfterNext(env);
        const body = beginCell().store(storeNftTransfer({
            $$type: 'NftTransfer', queryId: 7n, newOwner: deal.address, responseDestination: env.stranger.address,
            customPayload: null, forwardAmount: toNano('0.05'), forwardPayload: beginCell().storeUint(0, 1).asSlice(),
        })).endCell();
        // Step until our marked return has been REFUSED by the NFT; keep its bounce aside and
        // freeze the chain without it (as if the bounce were still travelling).
        const it = await env.chain.sendMessageIter(internal({ from: env.stranger.address, to: env.nft.address, value: toNano('0.2'), body }));
        let bounce: any = null;
        for (;;) {
            const r = await it.next(); if (r.done) break;
            const t: any = r.value;
            if (t.inMessage?.info?.src?.equals?.(deal.address) && t.inMessage.info.dest.equals(env.nft.address)) {
                bounce = t.outMessages.get(0); break;
            }
        }
        expect(bounce?.info?.bounced).toBe(true);
        const c2 = await Blockchain.create(); await c2.loadFrom(env.chain.snapshot()); c2.now = env.chain.now;
        env.chain = c2; env.seller = await c2.treasury('seller'); env.stranger = await c2.treasury('stranger');
        env.nft = c2.openContract(TestNft.fromAddress(env.nft.address));
        const d2 = c2.openContract(Deal.fromAddress(deal.address));
        expect(await d2.getReturningTo()).toEqualAddress(env.stranger.address);
        // The seller closes now (close does NOT wait for the return).
        await d2.send(env.seller.getSender(), { value: toNano('0.1') }, { $$type: 'DealClose', queryId: 0n });
        expect((await d2.getState()).closed).toBe(true);
        expect(await d2.getOwedTo()).toBeNull();
        await c2.sendMessage(bounce);                                   // the bounce lands now
        expect(await d2.getOwedTo()).toEqualAddress(env.stranger.address);
        expect(await d2.getReturningTo()).toBeNull();
        await unlock(env);
        await d2.send(env.seller.getSender(), { value: toNano('0.1') }, { $$type: 'RetryDelivery', queryId: 0n });
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('R5: an offer closed while a return is in flight ends owing nothing once the return is confirmed', async () => {
        const { offer } = await createOffer(env, toNano('5'), 1n);
        env.chain.now = env.chain.now! + 2 * 3600;                  // expired: arrivals are returned
        await giveToStranger(env);
        const body = beginCell().store(storeNftTransfer({
            $$type: 'NftTransfer', queryId: 8n, newOwner: offer.address, responseDestination: env.stranger.address,
            customPayload: null, forwardAmount: toNano('0.05'), forwardPayload: beginCell().storeUint(0, 1).asSlice(),
        })).endCell();
        const it = await env.chain.sendMessageIter(internal({ from: env.stranger.address, to: env.nft.address, value: toNano('0.2'), body }));
        for (;;) {
            const r = await it.next(); if (r.done) throw new Error('no return');
            const t: any = r.value;
            if (t.inMessage?.info?.src?.equals?.(offer.address) && t.inMessage.info.dest.equals(env.nft.address)) break;
        }
        await offer.send(env.buyer.getSender(), { value: toNano('0.05') }, { $$type: 'CloseOffer', queryId: 0n });
        for (;;) { const r = await it.next(); if (r.done) break; }   // Excesses lands now
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
        expect(await offer.getReturningTo()).toBeNull();
        expect(await offer.getOwedTo()).toBeNull();
    });

    it('F13: a stranger closing an expired offer must pay their own gas', async () => {
        const { offer } = await createOffer(env, toNano('5'), 1n);
        env.chain.now = env.chain.now! + 2 * 3600;
        const low = await offer.send(env.stranger.getSender(), { value: toNano('0.01') }, { $$type: 'CloseOffer', queryId: 0n });
        expect(low.transactions).toHaveTransaction({ to: offer.address, success: false });
        const ok = await offer.send(env.stranger.getSender(), { value: toNano('0.03') }, { $$type: 'CloseOffer', queryId: 0n });
        expect(ok.transactions).toHaveTransaction({ to: offer.address, success: true });
        expect((await offer.getState()).closed).toBe(true);
    });
});

describe('8-AI review round 1 follow-ups', () => {
    let env: Env;
    beforeEach(async () => { env = await setup(); });

    it('ChatGPT r1: an unrecorded NFT in a never-activated, still-open listing can be rescued by the registry owner', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address, 0n);   // silent: listing never activates
        expect((await sale.getState()).active).toBe(false);
        expect((await sale.getState()).closed).toBe(false);
        await rescue(env, sale.address, env.nft.address, env.seller.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    it('Perplexity r2: a rescue racing a real deposit closes the listing, so the late notification cannot make it buyable', async () => {
        const { sale } = await createSale(env, toNano('5'));
        const body = beginCell().store(storeNftTransfer({
            $$type: 'NftTransfer', queryId: 1n, newOwner: sale.address, responseDestination: env.seller.address,
            customPayload: null, forwardAmount: toNano('0.05'), forwardPayload: beginCell().storeUint(0, 1).asSlice(),
        })).endCell();
        // The seller's real deposit: the NFT now belongs to the Sale, its notification is held back.
        const it = await env.chain.sendMessageIter(internal({ from: env.seller.address, to: env.nft.address, value: toNano('0.2'), body }));
        let notice: any = null;
        for (;;) {
            const r = await it.next(); if (r.done) break;
            const t: any = r.value;
            for (const m of t.outMessages.values()) {
                if (m.info.type === 'internal' && m.info.dest.equals(sale.address) && m.info.src.equals(env.nft.address)) notice = m;
            }
            if (notice) break;
        }
        expect(notice).not.toBeNull();
        const c2 = await Blockchain.create(); await c2.loadFrom(env.chain.snapshot()); c2.now = env.chain.now;
        env.chain = c2;
        env.owner = await c2.treasury('owner'); env.seller = await c2.treasury('seller'); env.buyer = await c2.treasury('buyer');
        env.market = c2.openContract(Marketplace.fromAddress(env.market.address));
        env.nft = c2.openContract(TestNft.fromAddress(env.nft.address));
        const s2 = c2.openContract(Sale.fromAddress(sale.address));
        // The rescue lands first.
        await rescue(env, sale.address, env.nft.address, env.seller.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        expect((await s2.getState()).closed).toBe(true);
        // Then the late notification: it can't activate the closed listing.
        await c2.sendMessage(notice);
        expect((await s2.getState()).active).toBe(false);
        const buy = await s2.send(env.buyer.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        expect(buy.transactions).toHaveTransaction({ to: sale.address, success: false });
        // 8-AI round 3 (ChatGPT): the late notice is NOT returned (that would bounce and
        // record a false owedTo); nothing is recorded or locked.
        expect(await s2.getOwedTo()).toBeNull();
        expect(await s2.getReturningTo()).toBeNull();
        expect(await s2.getStrayFrom()).toBeNull();
        expect(await s2.getNftRescued()).toBe(true);
        // A later real arrival (with notice) is not auto-returned either: it stays owed to
        // nobody and the registry owner can rescue it again.
        await transferNft(env.nft, env.seller, sale.address);
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);
        expect(await s2.getOwedTo()).toBeNull();
        await rescue(env, sale.address, env.nft.address, env.seller.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    it('ChatGPT r1: an ACTIVE listing\'s NFT can never be rescued', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        const r = await rescue(env, sale.address, env.nft.address, env.owner.address);
        expect(r.transactions).toHaveTransaction({ to: sale.address, success: false });
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);
    });

    it('ChatGPT r1: a masterchain seller accepting a minimum-funded offer is paid and the buyer gets the NFT', async () => {
        const price = toNano('5');
        const r0 = await env.market.send(env.buyer.getSender(), { value: price + TRADE_GAS + toNano('0.05') }, {
            $$type: 'CreateOffer', queryId: 2n, nft: env.nft.address, collection: env.collection.address, price, durationHours: 24n,
        });
        const { Offer } = await import('../build/Marketplace/Marketplace_Offer');
        const { childOf } = await import('./helpers');
        const offer = env.chain.openContract(Offer.fromAddress(childOf(r0, env.market.address)));
        const mc = await env.chain.treasury('mcseller', { workchain: -1 });
        await env.nft.send(env.seller.getSender(), { value: toNano('0.1') }, {
            $$type: 'NftTransfer', queryId: 0n, newOwner: mc.address, responseDestination: env.seller.address,
            customPayload: null, forwardAmount: 0n, forwardPayload: beginCell().storeUint(0, 1).asSlice(),
        });
        const r = await transferNft(env.nft, mc, offer.address, toNano('0.001'));
        expect(r.transactions).toHaveTransaction({ to: offer.address, success: true, actionResultCode: 0 });
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
    });

    it('Perplexity r1: if an NFT never confirms a return (no Excesses), its next arrival releases the lock', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await giveToStranger(env);
        const body = beginCell().store(storeNftTransfer({
            $$type: 'NftTransfer', queryId: 5n, newOwner: sale.address, responseDestination: env.stranger.address,
            customPayload: null, forwardAmount: toNano('0.05'), forwardPayload: beginCell().storeUint(0, 1).asSlice(),
        })).endCell();
        // The stray is returned, but its Excesses receipt is LOST (never delivered).
        const it = await env.chain.sendMessageIter(internal({ from: env.stranger.address, to: env.nft.address, value: toNano('0.2'), body }));
        for (;;) {
            const r = await it.next(); if (r.done) throw new Error('no return');
            const t: any = r.value;
            if (t.inMessage?.info?.src?.equals?.(sale.address) && t.inMessage.info.dest.equals(env.nft.address)) break;
        }
        const c2 = await Blockchain.create(); await c2.loadFrom(env.chain.snapshot()); c2.now = env.chain.now;
        env.chain = c2; env.seller = await c2.treasury('seller'); env.stranger = await c2.treasury('stranger');
        env.nft = c2.openContract(TestNft.fromAddress(env.nft.address));
        const s2 = c2.openContract(Sale.fromAddress(sale.address));
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
        expect(await s2.getReturningTo()).toEqualAddress(env.stranger.address);   // stuck without the receipt
        // The NFT arrives again: the lock is released and it is returned (and confirmed) as usual.
        await transferNft(env.nft, env.stranger, sale.address, toNano('0.05'));
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
        expect(await s2.getReturningTo()).toBeNull();
        expect(await s2.getStrayFrom()).toBeNull();
    });
});
