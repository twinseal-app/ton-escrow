// PRIVATE until the next contract version is live (Kave, 16 Dec 2026).
// Evidence for the 8-AI review (part 2): closing paths still work at the MINIMUM funding the
// registry allows, so a payout can't fail the action phase and strand the NFT.
import { toNano } from '@ton/core';
import '@ton/test-utils';
import { Offer } from '../build/Marketplace/Marketplace_Offer';
import { Deal } from '../build/Marketplace/Marketplace_Deal';
import { setup, childOf, transferNft, Env, COMMITMENT, TRADE_GAS } from './helpers';

const CREATE_GAS = toNano('0.05');
const DEAL_CREATE_GAS = toNano('0.1');

async function minOffer(env: Env, price: bigint) {
    const r = await env.market.send(env.buyer.getSender(), { value: price + TRADE_GAS + CREATE_GAS }, {
        $$type: 'CreateOffer', queryId: 2n, nft: env.nft.address, collection: env.collection.address, price, durationHours: 24n,
    });
    return env.chain.openContract(Offer.fromAddress(childOf(r, env.market.address)));
}
async function minDeal(env: Env, price: bigint) {
    const r = await env.market.send(env.seller.getSender(), { value: COMMITMENT + DEAL_CREATE_GAS }, {
        $$type: 'CreateDeal', queryId: 3n, buyer: env.buyer.address, nft: env.nft.address,
        collection: env.collection.address, price, durationHours: 24n,
    });
    return env.chain.openContract(Deal.fromAddress(childOf(r, env.market.address)));
}

describe('Minimum funding: closing paths never fail the action phase', () => {
    let env: Env;
    beforeEach(async () => { env = await setup(); });

    for (const price of [toNano('1'), toNano('100')]) {
        it(`Offer at minimum funding (price ${price}), accepted with a 0.001 forward: NFT reaches the buyer`, async () => {
            const offer = await minOffer(env, price);
            const r = await transferNft(env.nft, env.seller, offer.address, toNano('0.001'));
            expect(r.transactions).not.toHaveTransaction({ from: offer.address, success: false });
            expect(r.transactions).toHaveTransaction({ on: offer.address, success: true, actionResultCode: 0 });
            expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
            expect((await offer.getState()).closed).toBe(true);
        });

        it(`Deal at minimum funding (price ${price}): buyer pays the minimum, seller deposits with exactly 0.05: swap completes`, async () => {
            const deal = await minDeal(env, price);
            await deal.send(env.buyer.getSender(), { value: price + TRADE_GAS + COMMITMENT }, { $$type: 'DealPay', queryId: 0n, expectedPrice: price });
            const r = await transferNft(env.nft, env.seller, deal.address, toNano('0.05'));
            expect(r.transactions).toHaveTransaction({ on: deal.address, success: true, actionResultCode: 0 });
            expect(await env.nft.getOwner()).toEqualAddress(env.buyer.address);
        });
    }

    it('Offer: a 1-nanoton forward buys no gas (TON skips the compute phase): NFT unrecorded, offer closes, only the registry owner can return it', async () => {
        const offer = await minOffer(env, toNano('5'));
        const r = await transferNft(env.nft, env.seller, offer.address, 1n);
        expect(r.transactions).toHaveTransaction({ on: offer.address, aborted: true });  // no code ran at all
        expect(await env.nft.getOwner()).toEqualAddress(offer.address);
        expect((await offer.getState()).closed).toBe(false);
        env.chain.now = env.chain.now! + 25 * 3600;
        await offer.send(env.stranger.getSender(), { value: toNano('0.05') }, { $$type: 'CloseOffer', queryId: 0n });
        expect(await offer.getOwedTo()).toBeNull();
        await env.market.send(env.owner.getSender(), { value: toNano('0.1') }, { $$type: 'RescueStrayVia', target: offer.address, queryId: 0n, nft: env.nft.address, to: env.seller.address });
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
    });

    it('Deal at minimum funding: seller deposits with exactly 0.05, deal expires, a stranger closes with exactly 0.03: NFT back to seller', async () => {
        const deal = await minDeal(env, toNano('5'));
        await transferNft(env.nft, env.seller, deal.address, toNano('0.05'));
        env.chain.now = env.chain.now! + 25 * 3600;
        const r = await deal.send(env.stranger.getSender(), { value: toNano('0.03') }, { $$type: 'DealClose', queryId: 0n });
        expect(r.transactions).toHaveTransaction({ on: deal.address, success: true, actionResultCode: 0 });
        expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
        expect(await deal.getOwedTo()).toBeNull();
    });
});
