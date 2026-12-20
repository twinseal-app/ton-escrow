// PRIVATE until the next contract version is live on mainnet (Kave, 16 Dec 2026).
// Whole-picture pass (ChatGPT): does a "send cfg.nft with a low forward, then RetryDelivery" loop drain the
// trade contract's balance? Measures the contract's balance change per full cycle.
import { toNano } from '@ton/core';
import '@ton/test-utils';
import { Sale } from '../build/Marketplace/Marketplace_Sale';
import { Deal } from '../build/Marketplace/Marketplace_Deal';
import { setup, childOf, transferNft } from './helpers';

const fwds = [toNano('0.0006'), toNano('0.0008'), toNano('0.0006'), toNano('0.001'), toNano('0.005'), toNano('0.01'), toNano('0.029')];

describe('notice-gas loop: balance change per cycle', () => {
    for (const fwd of fwds) {
        it(`Sale, forward ${fwd}`, async () => {
            const env = await setup();
            const r = await env.market.send(env.stranger.getSender(), { value: toNano('0.1') }, {
                $$type: 'CreateSale', queryId: 1n, nft: env.nft.address, collection: env.collection.address, price: toNano('5'),
            });
            const sale = env.chain.openContract(Sale.fromAddress(childOf(r, env.market.address)));
            const bal = async () => (await env.chain.getContract(sale.address)).balance;
            const start = await bal();
            const deltas: bigint[] = [];
            for (let i = 0; i < 5; i++) {
                const b0 = await bal();
                await transferNft(env.nft, env.seller, sale.address, fwd);
                expect(await env.nft.getOwner()).toEqualAddress(sale.address);
                await sale.send(env.seller.getSender(), { value: toNano('0.07') }, { $$type: 'RetryDelivery', queryId: 0n });
                expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
                deltas.push((await bal()) - b0);
            }
            for (const d of deltas) expect(d).toBeGreaterThan(-toNano('0.001'));
            console.log(`Sale fwd=${fwd} start=${start} deltas=${deltas.join(',')}`);
        });
        it(`Deal, forward ${fwd}`, async () => {
            const env = await setup();
            const r = await env.market.send(env.stranger.getSender(), { value: toNano('0.2') }, {
                $$type: 'CreateDeal', queryId: 3n, buyer: env.buyer.address, nft: env.nft.address,
                collection: env.collection.address, price: toNano('5'), durationHours: 24n,
            });
            const deal = env.chain.openContract(Deal.fromAddress(childOf(r, env.market.address)));
            const bal = async () => (await env.chain.getContract(deal.address)).balance;
            const deltas: bigint[] = [];
            for (let i = 0; i < 5; i++) {
                const b0 = await bal(); const s0 = (await env.chain.getContract(env.seller.address)).balance;
                await transferNft(env.nft, env.seller, deal.address, fwd);
                expect(await env.nft.getOwner()).toEqualAddress(deal.address);
                await deal.send(env.seller.getSender(), { value: toNano('0.07') }, { $$type: 'RetryDelivery', queryId: 0n });
                expect(await env.nft.getOwner()).toEqualAddress(env.seller.address);
                deltas.push((await bal()) - b0); deltas.push(s0 - (await env.chain.getContract(env.seller.address)).balance);
            }
            for (let k = 0; k < deltas.length; k += 2) expect(deltas[k]).toBeGreaterThan(-toNano('0.001'));
            for (let k = 1; k < deltas.length; k += 2) expect(deltas[k]).toBeGreaterThan(-deltas[k - 1] * 20n);
            console.log(`Deal fwd=${fwd} deltas=${deltas.join(',')}`);
        });
    }
});
