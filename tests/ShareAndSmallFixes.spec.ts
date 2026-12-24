// Improvement scan, 22 Dec 2026: Share buttons (items 82) and the small website/app fixes (item 83).
import { readFileSync } from 'fs';
import { join } from 'path';
import { dealShare, listingLink, listingShare, telegramShareUrl } from '../app/src/share';
import { itemFromStart } from '../app/src/chatCore';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const SALE = 'EQDugWPoiq-v9bxWJF_0c-GZlWRBJenA26Tv4iMd8oH5P5u0';

describe('Share buttons', () => {
    it('a shared listing link is one the app opens again as that listing', () => {
        const start = new URL(listingLink('TwinsealBot', SALE)).searchParams.get('startapp');
        expect(itemFromStart(start)).toBe(SALE);
        // Telegram's limit for a start parameter is 512 characters of A-Z a-z 0-9 _ -
        expect(start).toMatch(/^[A-Za-z0-9_-]{1,512}$/);
    });

    it("opens Telegram's own share screen with exactly the link and the text, whatever the name holds", () => {
        const s = listingShare('TwinsealBot', SALE, 'Swiss Watch #25486 & more?', '12.5')!;
        const u = new URL(telegramShareUrl(s));
        expect(u.origin + u.pathname).toBe('https://t.me/share/url');
        expect([...u.searchParams.keys()]).toEqual(['url', 'text']);
        expect(u.searchParams.get('url')).toBe(s.url);
        expect(u.searchParams.get('text')).toBe(s.text);
        expect(s.text).toContain('Swiss Watch #25486 & more? is for sale on Twinseal for 12.5 GRAM');
        expect(s.text).not.toMatch(/\bTON\b/);
    });

    it('a name that is still loading is never shared as "Unnamed item"; without a bot there is no Share', () => {
        expect(listingShare('TwinsealBot', SALE, 'Unnamed item', '1')!.text).toMatch(/^This item is for sale/);
        expect(dealShare('https://t.me/x', 'Unnamed item', '1').text).toContain('the item for 1 GRAM');
        expect(listingShare('', SALE, '@name', '1')).toBeNull();
    });

    it('a listing is offered for sharing only when a buyer could buy it', () => {
        expect(src('app/src/ui/Market.tsx')).toContain('const share = !ended && !stale && v?.ok ?');
        expect(src('app/src/ui/Sell.tsx')).toContain('const share = live && listing && picked.vetted ?');
        expect(src('app/src/ui/Sell.tsx')).toContain('share: price !== undefined && m.item?.verified ?');
        expect(src('app/src/ui/MyTrades.tsx')).toContain('const share = !renew && knownCollectionName(s.cfg.collection) ?');
    });

    it('the deal link is shared by the seller only, and not after the deadline', () => {
        expect(src('app/src/ui/MyTrades.tsx')).toMatch(/\{isSeller && !expired && <div[\s\S]{0,300}dealShare\(link/);
    });
});

describe('website: preview picture, wording, search files', () => {
    const html = src('site/index.html');
    const worker = src('site/_worker.js');

    it('links show our own 1200 x 630 picture, on the home page and on /check', () => {
        for (const p of [html, worker]) {
            expect(p).toContain('<meta property="og:image" content="https://twinseal.app/img/share.png">');
            expect(p).toContain('<meta name="twitter:card" content="summary_large_image">');
        }
        const png = readFileSync(join(__dirname, '..', 'site/img/share.png'));
        expect(png.subarray(1, 4).toString()).toBe('PNG');
        expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    });

    it('an unknown address gets a real "not found" page (404.html), kept out of search engines', () => {
        const p = src('site/404.html');
        expect(p).toContain('<meta name="robots" content="noindex">');
        expect(p).toContain('href="/"');
        expect(p).not.toMatch(/<script|style=/i);
    });

    it('robots.txt, the sitemap and security.txt say what is true', () => {
        expect(src('site/robots.txt')).toContain('Sitemap: https://twinseal.app/sitemap.xml');
        expect([...src('site/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(['https://twinseal.app/', 'https://twinseal.app/check']);
        const s = src('site/.well-known/security.txt');
        expect(s).toMatch(/^Contact: https:\/\/github\.com\/twinseal-app\/ton-escrow\/security\/advisories\/new$/m);
        expect(s).toMatch(/^Expires: \d{4}-\d\d-\d\dT[\d:.]+Z$/m);
    });

    it('says the host adds scripts that the page blocks, and gives the honest refund time and fee cap', () => {
        const terms = src('app/src/ui/Terms.tsx');
        for (const p of [html, terms]) {
            expect(p).not.toContain('few hours');
            // Measured 23-24 Dec 2026: the keeper starts about every 15 minutes (keeper-timer.yml).
            expect(p).toContain('usually within half an hour, sometimes longer');
            expect(p).not.toContain('up to a day');
            expect(p).toContain('minimum fee');
        }
        const alerts = src('chat-server/src/tradeAlerts.ts');
        expect(alerts.match(/usually within half an hour, sometimes longer/g)).toHaveLength(2);
        expect(alerts).not.toContain('up to a day');
        expect(html).toContain("the page's safety rules stop them from running");
        expect(html).toContain("default-src 'none'"); // the rule that stops them
        expect(html).not.toMatch(/script-src/);
        expect(terms).not.toContain('not decided yet');
    });
});

describe('app wording', () => {
    it('the private-deal form says when the 0.1 GRAM commitment is lost', () => {
        const sell = src('app/src/ui/Sell.tsx');
        expect(sell).not.toContain('everyone gets their deposit back');
        expect(sell).toContain("the side that didn't loses its 0.1 GRAM to the other");
    });
    it('the beta sheet keeps the warning on top and folds the long part; .ton domains are named', () => {
        const app = src('app/src/App.tsx');
        const sheet = app.slice(app.indexOf('function TrustSheet'), app.indexOf('function AnyOffer'));
        const fold = sheet.indexOf('<details');
        expect(sheet.indexOf('Not yet professionally audited')).toBeLessThan(fold);
        expect(sheet.indexOf('We never DM you first')).toBeLessThan(fold);
        expect(sheet.indexOf('Escrow contracts: automated security scanners')).toBeGreaterThan(fold);
        expect(sheet).toContain('TON DNS for .ton domains');
        expect(src('chat-server/src/server.ts')).toContain('usernames, numbers, gifts and .ton domains with on-chain escrow');
    });
});
