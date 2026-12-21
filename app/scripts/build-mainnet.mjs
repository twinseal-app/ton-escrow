// Mainnet build for Cloudflare Pages (or any static host).
// Build command:  cd app && npm ci && npm run build:mainnet     Output: app/dist
// Off Cloudflare, set APP_URL = the public address. On Cloudflare the live address below is always used.
// Optional: VITE_TONCENTER_KEY (a mainnet toncenter API key for the app).
import { readFileSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';

const cfg = JSON.parse(readFileSync(new URL('../../config/registry.mainnet.json', import.meta.url), 'utf8'));
// Locked chat on the live app is switched by this reviewed file, not by dashboard variables (switch-on PR).
const locked = JSON.parse(readFileSync(new URL('../../config/locked-chat.json', import.meta.url), 'utf8'));
// The live app's address (item 8, owner's choice 17 Dec 2026). Cloudflare builds (live and preview copies) use it
// whatever the dashboard's APP_URL says: wallets sign their sign-in proofs for this domain, and the chat server
// accepts exactly this one (FRONTEND_DOMAIN in chat-server/wrangler.toml; a test checks they match).
const LIVE_APP_URL = 'https://app.twinseal.app';
// The TON Connect manifest stays on the old pages.dev address, outside the twinseal.app zone, so Cloudflare's Bot
// Fight Mode on that zone can never block a wallet's server from reading it. Its "url" names the new address.
const MANIFEST_HOST = 'https://twinseal.pages.dev';
const onCloudflare = !!process.env.CF_PAGES_BRANCH;
const appUrl = (onCloudflare ? LIVE_APP_URL : (process.env.APP_URL || '')).replace(/\/$/, '');
if (!/^https:\/\//.test(appUrl)) throw new Error("Set APP_URL to the app's https address (e.g. https://twinseal.pages.dev).");
const env = {
    ...process.env,
    VITE_NETWORK: 'mainnet',
    VITE_REGISTRY: cfg.registry,
    VITE_OWNER: cfg.owner,
    VITE_FEE_WALLET: cfg.feeWallet,
    // Wallets sign proofs for the manifest's domain (APP_URL), so locked chat checks that domain (item 66 fix:
    // the test copy used its own address and refused a good wallet approval).
    VITE_APP_DOMAIN: new URL(appUrl).hostname,
    ...(onCloudflare ? { VITE_MANIFEST_URL: `${MANIFEST_HOST}/tonconnect-manifest.json` } : {}),
    VITE_BOT_USERNAME: process.env.VITE_BOT_USERNAME || 'TwinsealBot',
    VITE_KNOWN_COLLECTIONS: '', // mainnet: only the list built into config.ts
};
// Only the live branch is ever built (8-AI review, 21 Dec 2026). The locked-chat test copy (item 66) is gone and
// preview builds are switched off (item 73, 19 Dec 2026); if a preview build is ever switched on again, any
// pushed branch would otherwise become a public copy of the mainnet app, so such a build stops here.
const branch = process.env.CF_PAGES_BRANCH || '';
if (branch && branch !== 'main') {
    throw new Error(`Refusing to build branch "${branch}": only main is built for mainnet (preview builds stay off).`);
}
env.VITE_TEST_COPY = ''; // the live app: never a test copy, whatever the host sets
// config/locked-chat.json decides, so a dashboard variable can neither switch it on nor point it elsewhere.
env.VITE_E2EE = locked.on === true ? '1' : '';
env.VITE_E2EE_REVOKE = locked.on === true ? String(locked.revoke || '') : '';
env.VITE_E2EE_ROOT = locked.on === true ? String(locked.publisher || '') : '';
if (env.VITE_E2EE === '1') {
    // Whole-picture review W-6: the live app never runs locked chat with a safety check silently skipped.
    if (!env.VITE_E2EE_REVOKE || !env.VITE_E2EE_ROOT) throw new Error('Locked chat is on in config/locked-chat.json but its revoke or publisher address is empty: the live app is not built (the last good version stays live).');
    console.log('Live build with VITE_E2EE=1');
}
// Fail closed (Meta AI, part 12 debate): the chat server must be reached over https.
if (env.VITE_CHAT_API && !/^https:\/\/[^/\s]+/.test(env.VITE_CHAT_API)) throw new Error('VITE_CHAT_API must be an https:// address.');
console.log(`Mainnet build: registry ${cfg.registry}, owner ${cfg.owner}, fee wallet ${cfg.feeWallet}, url ${appUrl}`);
execSync('npm run build', { stdio: 'inherit', env });
const manifest = { url: appUrl, name: 'Twinseal', iconUrl: `${onCloudflare ? MANIFEST_HOST : appUrl}/icon.png` };
writeFileSync(new URL('../dist/tonconnect-manifest.json', import.meta.url), JSON.stringify(manifest, null, 2));
// Security headers (Cloudflare Pages reads dist/_headers).
writeFileSync(new URL('../dist/_headers', import.meta.url), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=31536000
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/tonconnect-manifest.json
  Access-Control-Allow-Origin: *
`);
console.log('Wrote dist/tonconnect-manifest.json and dist/_headers');
