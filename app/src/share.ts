// The "Share" buttons: Telegram's own "send to a chat" screen, filled in with a link and one plain sentence.
// Nothing is sent by the app: the person picks the chat (or closes the screen). Shared links open the listing or
// deal inside Twinseal, where it is checked against the blockchain like any other, so the text is only an invitation.

export type Share = { url: string; text: string };

/** Link that opens a listing in the app: t.me/<bot>?startapp=item_<listing address>. '' without a bot. */
export function listingLink(bot: string, sale: string): string {
    return bot ? `https://t.me/${bot}?startapp=item_${sale}` : '';
}

const known = (name: string) => (!name || name === 'Unnamed item' ? null : name);

/** What a shared listing says. The price is the one shown when it was shared; the app always shows the current one. */
export function listingShare(bot: string, sale: string, name: string, price: string): Share | null {
    const url = listingLink(bot, sale);
    return url ? { url, text: `${known(name) ?? 'This item'} is for sale on Twinseal for ${price} GRAM. It waits in an escrow contract: you pay and get it in the same step.` } : null;
}

/** What a shared private deal says to the buyer. */
export function dealShare(url: string, name: string, price: string): Share {
    return { url, text: `Our private deal on Twinseal: ${known(name) ?? 'the item'} for ${price} GRAM. Open it, check the item, the price and my wallet address, then pay. Only the buyer's wallet set in the deal can pay.` };
}

/** Telegram's share screen for a link and a text. */
export function telegramShareUrl(s: Share): string {
    return `https://t.me/share/url?url=${encodeURIComponent(s.url)}&text=${encodeURIComponent(s.text)}`;
}
