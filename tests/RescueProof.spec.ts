// The owner's rescue page shows the wallet that really put the item into the trade, and the destination check
// asks for characters 5-10 as well as the last 6 (8-AI review of the changes since 16 Dec, 21 Dec 2026).
import { readFileSync } from 'fs';
import { Address, beginCell } from '@ton/core';
import { findItemSender, itemSenderFromTxs, ItemTx, PagedTx } from '../app/src/itemSender';

const a = (n: number) => new Address(0, Buffer.alloc(32, n));
const trade = a(7), seller = a(1), other = a(2);
const transfer = (newOwner: Address) => beginCell().storeUint(0x5fcc3d14, 32).storeUint(0, 64).storeAddress(newOwner).storeAddress(newOwner).storeBit(0).storeCoins(0).storeBit(0).endCell();
const ok = { type: 'generic', aborted: false, computePhase: { type: 'vm', success: true } };
const tx = (src: Address | null, body = transfer(trade), description: any = ok): ItemTx =>
    ({ inMessage: src ? { info: { type: 'internal', src }, body } : null, description });

describe('rescue page: proven previous owner', () => {
    it('finds the newest successful transfer into the trade and returns its sender', () => {
        expect(itemSenderFromTxs([tx(other, transfer(a(9))), tx(seller), tx(other)], trade)?.equals(seller)).toBe(true);
    });
    it('ignores failed or aborted transfers, transfers to someone else, other messages and external messages', () => {
        const failed = { ...ok, computePhase: { type: 'vm', success: false } };
        const txs = [tx(other, transfer(trade), failed), tx(other, transfer(trade), { ...ok, aborted: true }), tx(other, transfer(a(9))),
            tx(other, beginCell().storeUint(0x12345678, 32).storeUint(0, 64).storeAddress(trade).endCell()), tx(other, beginCell().endCell()), tx(null),
            { inMessage: { info: { type: 'external-in' }, body: transfer(trade) }, description: ok }];
        expect(itemSenderFromTxs(txs, trade)).toBeNull();
        expect(itemSenderFromTxs([...txs, tx(seller)], trade)?.equals(seller)).toBe(true);
    });
    it('pages through up to 500 transactions and never misses one at a page boundary, whether the node repeats the start or not', async () => {
        // 250 junk transactions, newest first, then the real transfer (index 250); lt counts down
        const txs: PagedTx[] = Array.from({ length: 260 }, (_, i) => ({
            ...(i === 250 ? tx(seller) : tx(other, transfer(a(9)))), lt: BigInt(1000 - i), hash: () => Buffer.alloc(32, i % 256),
        }));
        for (const inclusive of [false, true]) {
            const page = async ({ limit, lt }: { limit: number; lt?: string }) => {
                const start = lt === undefined ? 0 : txs.findIndex((t) => t.lt.toString() === lt) + (inclusive ? 0 : 1);
                return txs.slice(start, start + limit);
            };
            expect((await findItemSender(page, trade))?.equals(seller)).toBe(true);
            expect(await findItemSender(page, trade, 2)).toBeNull();   // only 200 read: not found, never a wrong one
        }
        // the transfer exactly on the first transaction of page 2
        const edge: PagedTx[] = txs.slice(150);   // now the real transfer is index 100
        const page = async ({ limit, lt }: { limit: number; lt?: string }) => {
            const start = lt === undefined ? 0 : edge.findIndex((t) => t.lt.toString() === lt) + 1;
            return edge.slice(start, start + limit);
        };
        expect((await findItemSender(page, trade))?.equals(seller)).toBe(true);
    });
    it('the page shows it, needs a separate tick to send anywhere else, and checks it again before preparing', () => {
        const rs = readFileSync('app/src/ui/Rescue.tsx', 'utf8');
        expect(rs).toContain("itemSender(nft, tA).catch((): 'unknown' => 'unknown')");
        expect(rs).toContain('const destinationOk = sameAsSender || elsewhere;');
        expect(rs).toContain('&& confirmed && destinationOk;');
        expect(rs).toContain("if (!elsewhere && !(again.sentBy instanceof Address && again.sentBy.equals(toA))) return setErr(");
    });
    it('the destination check needs characters 5-10 and the last 6, in either address form', () => {
        const rs = readFileSync('app/src/ui/Rescue.tsx', 'utf8');
        expect(rs).toContain('&& typedMid.length === 6 && (typedMid === full.slice(4, 10) || typedMid === plain.slice(4, 10));');
        // characters 5-10 sit inside the hash: the same in both forms
        const x = a(3);
        expect(x.toString().slice(4, 10)).toBe(x.toString({ bounceable: false }).slice(4, 10));
        expect(x.toString().slice(0, 2)).not.toBe(x.toString({ bounceable: false }).slice(0, 2));
    });
    it('older-version text and the never-live listing warning', () => {
        const rs = readFileSync('app/src/ui/Rescue.tsx', 'utf8');
        expect(rs).toContain("This page can't prepare a rescue for a trade on the older contract version.");
        expect(rs).not.toContain('which has no rescue order');
        expect(rs).toContain('This also closes the listing and refunds its GRAM to the lister (who may not own this item).');
    });
});
