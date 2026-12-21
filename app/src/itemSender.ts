import { Address, Cell } from '@ton/core';

/** A transaction as TonClient returns it: only the parts the item-sender check reads. */
export type ItemTx = { inMessage?: { info: { type: string; src?: unknown }; body: Cell } | null; description: any };
/**
 * Who put this item into the trade (8-AI review, 21 Dec 2026): in the item's own transactions, newest first,
 * the latest successful NFT transfer (op 0x5fcc3d14) whose new owner is the trade. The item contract accepts a
 * transfer only from its owner at that moment, so the sender is that owner: the "proven previous owner" the
 * rescue page shows next to the destination. null = none found in what was read.
 */
export function itemSenderFromTxs(txs: ItemTx[], trade: Address): Address | null {
    for (const tx of txs) {
        const m = tx.inMessage;
        // An internal message always has a source address (checked by shape, not instanceof: tests load a second copy of @ton/core).
        const src = m?.info.type === 'internal' ? m.info.src as Address | undefined : undefined;
        if (!m || !src || typeof src.equals !== 'function' || typeof src.workChain !== 'number') continue;
        const d = tx.description;
        if (!d || d.type !== 'generic' || d.aborted || d.computePhase?.type !== 'vm' || !d.computePhase.success) continue;
        try {
            const sl = m.body.beginParse();
            if (sl.remainingBits < 32 + 64 || sl.loadUint(32) !== 0x5fcc3d14) continue;
            sl.loadUintBig(64);
            if (sl.loadAddress().equals(trade)) return src;
        } catch { continue; }
    }
    return null;
}

/** A transaction with what paging needs (TonClient's Transaction has these). */
export type PagedTx = ItemTx & { lt: bigint; hash: () => Buffer };
/**
 * Pages through the item's transactions, newest first, up to `pages` pages of 100, until the sender is found.
 * toncenter answers the page AFTER (lt, hash) (checked live 22 Dec 2026); a repeated (lt, hash) transaction is
 * dropped instead of skipping one blindly, so nothing is missed at a page boundary either way.
 */
export async function findItemSender(page: (opts: { limit: number; lt?: string; hash?: string }) => Promise<PagedTx[]>, trade: Address, pages = 5): Promise<Address | null> {
    let lt: string | undefined, hash: string | undefined;
    for (let i = 0; i < pages; i++) {
        const txs = await page({ limit: 100, lt, hash });
        const fresh = lt === undefined ? txs : txs.filter((t) => !(t.lt.toString() === lt && t.hash().toString('base64') === hash));
        const found = itemSenderFromTxs(fresh, trade);
        if (found) return found;
        if (txs.length < 100 || !fresh.length) return null;
        const last = txs[txs.length - 1];
        lt = last.lt.toString(); hash = last.hash().toString('base64');
    }
    return null;
}
