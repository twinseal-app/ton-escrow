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
