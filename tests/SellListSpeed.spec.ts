// Owner's test sale, 20 Dec 2026: (1) a wallet with 115 NFTs (54 claiming the Telegram usernames collection)
// waited about a minute on "Loading your items…" while each claim was checked one by one; (2) a two-line
// button label spilled out of its button on the sign sheet. Both checked here.
import { readFileSync } from 'fs';
const f = (p: string) => readFileSync(p, 'utf8');

describe('Sell item list shows before the collection checks finish', () => {
    const s = f('app/src/chain.ts');
    const owned = s.slice(s.indexOf('export async function ownedNfts'), s.indexOf('export async function confirmedCollection'));
    it('hands over a first list before the slow checks, with unconfirmed claims marked', () => {
        const first = owned.indexOf('onFirst(sortOwned(');
        expect(first).toBeGreaterThan(0);
        expect(first).toBeLessThan(owned.indexOf('await proveItems('));
        // every name in the early list goes through the "(unverified)" marker
        expect(owned).toContain("onFirst(sortOwned(out.map((o) => ({ ...o, name: shownLabel(o.address.toRawString(), o.name) }))))");
        // the early list is a copy: the final pass cannot change what was already shown behind its back
        expect(owned).toContain('...o, name:');
    });
    it('the picker uses the early list, then the checked one', () => {
        const p = f('app/src/ui/Picker.tsx');
        expect(p).toContain('ownedNfts(Address.parse(me), 500, (first) => { if (live) setList(first); }).then((l) => { if (live) setList(l); })');
    });
    it('the Sell screen still checks the picked item itself (unverified until its collection answers)', () => {
        const sell = f('app/src/ui/Sell.tsx');
        expect(sell).toMatch(/collectionLabel: n\.group\.vetted \? CHECKING : n\.group\.label, vetted: false/);
    });
});

describe('sign sheet buttons are never squeezed', () => {
    it('sheet parts do not shrink, so a long label makes its button taller instead of spilling out', () => {
        expect(f('app/src/styles.css')).toContain('.sheet > * { flex-shrink: 0; }');
    });
});
