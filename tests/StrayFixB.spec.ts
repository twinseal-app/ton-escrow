// PRIVATE until the next contract version is live on mainnet (Kave, 16 Dec 2026).
// Fix B (closes R7-8) and item C, agreed by all 8 AIs on 16 Dec 2026:
// - An NFT that reaches a trade WITHOUT a notification is never handed to the trade's creator
//   (who may not own it). It is owed to nobody; only the registry owner (2-of-3 multisig) can
//   return it with RescueStray, which the registry logs on-chain (RescueRequested).
// - Item C: a closing delivery is marked and confirmed by the NFT's Excesses receipt. After that
//   the trade owes the NFT to nobody, so a later silent re-send cannot be pulled to the old buyer/seller.
import { toNano } from '@ton/core';
import { internal } from '@ton/sandbox';
import { beginCell } from '@ton/core';
import '@ton/test-utils';
import { Sale, storeRetryDelivery } from '../build/Marketplace/Marketplace_Sale';
import { Deal } from '../build/Marketplace/Marketplace_Deal';
import { setup, childOf, transferNft, createSale, createDeal, createOffer, Env, TRADE_GAS, COMMITMENT } from './helpers';

const retry = (env: Env, c: { send: Function }, value = toNano('0.07')) =>
    (c as any).send(env.stranger.getSender(), { value }, { $$type: 'RetryDelivery', queryId: 0n });
const rescue = (env: Env, who: any, target: any, to: any) =>
    env.market.send(who.getSender(), { value: toNano('0.1') }, { $$type: 'RescueStrayVia', target, queryId: 0n, nft: env.nft.address, to });
const lock = (env: Env, locked: boolean) => env.nft.send(env.stranger.getSender(), { value: toNano('0.02') }, { $$type: 'SetLocked', locked });

async function scamSale(env: Env) {
    const r = await env.market.send(env.stranger.getSender(), { value: toNano('0.1') }, {
        $$type: 'CreateSale', queryId: 1n, nft: env.nft.address, collection: env.collection.address, price: toNano('5'),
    });
    return env.chain.openContract(Sale.fromAddress(childOf(r, env.market.address)));
}
async function scamDeal(env: Env) {
    const r = await env.market.send(env.stranger.getSender(), { value: toNano('0.2') }, {
        $$type: 'CreateDeal', queryId: 3n, buyer: env.buyer.address, nft: env.nft.address,
        collection: env.collection.address, price: toNano('5'), durationHours: 24n,
    });
    return env.chain.openContract(Deal.fromAddress(childOf(r, env.market.address)));
}

describe('Fix B: an NFT sent with no notification never goes to the trade creator', () => {
    let env: Env;
    beforeEach(async () => { env = await setup(); });

    it('Sale: owner is tricked into a silent send, lister cancels: the NFT stays, only the registry owner can return it', async () => {
        const sale = await scamSale(env);
        await transferNft(env.nft, env.seller, sale.address, 0n);           // real owner, no notification
        await sale.send(env.stranger.getSender(), { value: toNano('0.2') }, { $$type: 'CancelSale', queryId: 0n });
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);      // NOT to the lister
        const st = await sale.getState();
        expect(st.closed).toBe(true);
        expect(st.nftTo).toBeNull();
        expect(await sale.getOwedTo()).toBeNull();
        await retry(env, sale);                                               // owed to nobody: nothing moves
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);
        await rescue(env, env.stranger, sale.address, env.stranger.address); // only the registry owner
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);
        const r = await rescue(env, env.owner, sale.address, env.seller.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        // The rescue is logged on-chain by the registry (external message).
        expect(r.externals.length).toBeGreaterThan(0);
    });

    it('Deal: owner is tricked into a silent send, creator closes: the NFT stays, only the registry owner can return it', async () => {
        const deal = await scamDeal(env);
        await transferNft(env.nft, env.seller, deal.address, 0n);
        await deal.send(env.stranger.getSender(), { value: toNano('0.05') }, { $$type: 'DealClose', queryId: 0n });
        expect(await env.nft.getOwner()).toEqualAddress(deal.address);
        expect((await deal.getState()).nftTo).toBeNull();
        expect(await deal.getOwedTo()).toBeNull();
        await retry(env, deal);
        expect(await env.nft.getOwner()).toEqualAddress(deal.address);
        await rescue(env, env.owner, deal.address, env.seller.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    it('Sale: an honest active listing cancelled still returns the NFT to its seller at once', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        expect((await sale.getState()).active).toBe(true);
        await sale.send(env.seller.getSender(), { value: toNano('0.2') }, { $$type: 'CancelSale', queryId: 0n });
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        expect((await sale.getState()).nftTo!).toEqualAddress(env.seller.address);
        expect(await sale.getOwedTo()).toBeNull();   // delivered and confirmed
    });

    it('Deal: an honest deposited deal closed still returns the NFT to its seller at once', async () => {
        const { deal } = await createDeal(env, toNano('5'));
        await transferNft(env.nft, env.seller, deal.address);
        expect((await deal.getState()).sellerDeposited).toBe(true);
        await deal.send(env.seller.getSender(), { value: toNano('0.05') }, { $$type: 'DealClose', queryId: 0n });
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        expect(await deal.getOwedTo()).toBeNull();
    });

    it('rescue of cfg.nft is refused while the trade still owes it to someone (bounced delivery)', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        await lock(env, true);
        await sale.send(env.buyer.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);
        expect(await sale.getOwedTo()).toEqualAddress(env.buyer.address);
        await lock(env, false);
        await rescue(env, env.owner, sale.address, env.owner.address);       // owed to the buyer: refused
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);
        await retry(env, sale);                                               // anyone pulls it, only to the buyer
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
        expect(await sale.getOwedTo()).toBeNull();
    });

    it('rescue of cfg.nft is refused while a delivery is in flight', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        await lock(env, true);
        await sale.send(env.buyer.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        await lock(env, false);
        const body = beginCell().store(storeRetryDelivery({ $$type: 'RetryDelivery', queryId: 0n })).endCell();
        const it1 = await env.chain.sendMessageIter(internal({ from: env.stranger.address, to: sale.address, value: toNano('0.07'), body }), { allowParallel: true });
        await it1.next();                                                     // retry sent, not yet confirmed
        const r = await rescue(env, env.owner, sale.address, env.owner.address);
        expect(r.transactions).toHaveTransaction({ to: sale.address, success: false });
        for await (const _ of it1) { /* delivery + receipt */ }
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
    });
});

describe('Item C: after a confirmed delivery, a closed trade owes the NFT to nobody', () => {
    let env: Env;
    beforeEach(async () => { env = await setup(); });

    it('Sale: buyer later gets the item back from a victim\'s silent re-send only via the registry owner, never by RetryDelivery', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        const r = await sale.send(env.buyer.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
        // The NFT's gas change is forwarded to the buyer.
        expect(r.transactions).toHaveTransaction({ from: sale.address, to: env.buyer.address, success: true });
        expect(await sale.getOwedTo()).toBeNull();
        expect((await sale.getState()).nftTo!).toEqualAddress(env.buyer.address);   // the sale's record is kept
        // The buyer resells elsewhere to a victim (stranger), then talks them into a silent send to the old sale.
        await transferNft(env.nft, env.buyer, env.stranger.address, 0n);
        await transferNft(env.nft, env.stranger, sale.address, 0n);
        await sale.send(env.buyer.getSender(), { value: toNano('0.1') }, { $$type: 'RetryDelivery', queryId: 0n });
        expect(await env.nft.getOwner()).toEqualAddress(sale.address);              // NOT back to the old buyer
        await rescue(env, env.owner, sale.address, env.stranger.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('Deal: after settlement, a silent re-send cannot be pulled to the old buyer', async () => {
        const price = toNano('5');
        const { deal } = await createDeal(env, price);
        await transferNft(env.nft, env.seller, deal.address);
        await deal.send(env.buyer.getSender(), { value: price + TRADE_GAS + COMMITMENT }, { $$type: 'DealPay', queryId: 0n, expectedPrice: price });
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
        expect(await deal.getOwedTo()).toBeNull();
        await transferNft(env.nft, env.buyer, env.stranger.address, 0n);
        await transferNft(env.nft, env.stranger, deal.address, 0n);
        await retry(env, deal);
        expect(await env.nft.getOwner()).toEqualAddress(deal.address);
        await rescue(env, env.owner, deal.address, env.stranger.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('Offer: after acceptance, a silent re-send cannot be pulled to the old buyer', async () => {
        const { offer } = await createOffer(env, toNano('3'));
        await transferNft(env.nft, env.seller, offer.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
        expect(await offer.getOwedTo()).toBeNull();
        await transferNft(env.nft, env.buyer, env.stranger.address, 0n);
        await transferNft(env.nft, env.stranger, offer.address, 0n);
        await retry(env, offer);
        expect(await env.nft.getOwner()).toEqualAddress(offer.address);
        await rescue(env, env.owner, offer.address, env.stranger.address);
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('a re-send WITH a notification after close is returned to its sender at once (no rescue needed)', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        await sale.send(env.buyer.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        await transferNft(env.nft, env.buyer, env.stranger.address, 0n);
        await transferNft(env.nft, env.stranger, sale.address);              // normal forward amount
        expect(await env.nft.getOwner()).toEqualAddress(env.stranger.address);
    });

    it('a delivery that bounces passes the bounced gas on to the recipient and keeps them on record', async () => {
        const { sale } = await createSale(env, toNano('5'));
        await transferNft(env.nft, env.seller, sale.address);
        await lock(env, true);
        await sale.send(env.buyer.getSender(), { value: toNano('5') + TRADE_GAS }, { $$type: 'Buy', queryId: 0n, expectedPrice: toNano('5') });
        expect(await sale.getOwedTo()).toEqualAddress(env.buyer.address);
        expect((await env.chain.getContract(sale.address)).balance).toBeLessThanOrEqual(toNano('0.01'));
    });
});
