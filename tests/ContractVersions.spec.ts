// PRIVATE until the next contract version is live on mainnet (Kave, 16 Dec 2026).
// Item 78: the app, keeper and chat server must keep working with trades on the version 1 registry
// (the first mainnet contracts) after the switch to version 2, and must never take one version's code
// for the other's registry.
import { readFileSync } from 'fs';
import { Address, beginCell, Cell, contractAddress, toNano } from '@ton/core';
import { Blockchain } from '@ton/sandbox';
import '@ton/test-utils';
import { Sale } from '../build/Marketplace/Marketplace_Sale';
import { Offer } from '../build/Marketplace/Marketplace_Offer';
import { Deal } from '../build/Marketplace/Marketplace_Deal';
import { V1_HEX, V1_REGISTRIES, registryVersion, tradeAddress, tradeInit, v1Hash } from '../scripts/contractVersions';
import { ChainReads, DEAL_CODE_HASHES, SALE_CODE_HASHES, resolveItem, sellerStillHolds } from '../chat-server/src/chain';

const LIVE_V1 = { // what the live mainnet chat server and keeper pinned before the switch (44ce335)
    sale: '9345e05bbc6fceb38d58bb56212ffa1e7c475d81a1fa5867252fe11e311ecae6',
    offer: '4c644dbbf72b308faae06d9821b9ddb9211cec3f6fa90711ae40d3d5f9673a93',
    deal: '9bbe83676f1c1919abe05d7c5356b73640b5f8de3ddf649b1917b631d5c81891',
};
const OLD = V1_REGISTRIES[0];
const NEW = Address.parse('EQCA14o1-VWhS2efqoh_9M1b_A9DtKTuoqfmkn83AbJzwnPi'); // any other address stands in for the new registry
const a = (n: number) => new Address(0, Buffer.alloc(32, n));

describe('contract versions: the recorded version 1 code', () => {
    it('is exactly the code the live mainnet contracts run (the pins of 44ce335)', () => {
        expect(v1Hash('sale')).toBe(LIVE_V1.sale);
        expect(v1Hash('offer')).toBe(LIVE_V1.offer);
        expect(v1Hash('deal')).toBe(LIVE_V1.deal);
        // Before the switch the old registry is the configured one; after it, it must be listed as retired
        // (so the keeper still closes its expired offers and deals).
        const cfg = JSON.parse(readFileSync('config/registry.mainnet.json', 'utf8'));
        const known = [cfg.registry, ...(cfg.retired ?? [])].map((x: string) => Address.parse(x));
        expect(known.some((x) => x.equals(OLD))).toBe(true);
    });
    it('the keeper also sweeps every retired registry, each with its own saved state', () => {
        const y = readFileSync('.github/workflows/keeper.yml', 'utf8');
        expect(y).toContain('- name: Sweep older registries');
        expect(y).toMatch(/REGISTRY="\$old" STATE_FILE="keeper-state-old-\$id\.json"/);
        expect(y).toContain("OLDER_SWEEP: '1'");
        expect(readFileSync('scripts/keeper.ts', 'utf8')).toContain("if (process.env.OLDER_SWEEP === '1' && version !== 1) {");
        expect(y.match(/path: keeper-state\*\.json/g)?.length).toBe(2);
        expect(y).toContain("hashFiles('keeper-state*.json')");
    });
    it('the app has the same version 1 code as the keeper and chat server', () => {
        const app = readFileSync('app/src/contractVersions.ts', 'utf8');
        for (const k of ['sale', 'offer', 'deal'] as const) expect(app).toContain(`${k}: '${V1_HEX[k]}'`);
        expect(app).not.toContain("from './config'"); // stays importable from tests
    });
    it('the app knows the same version 1 registry', () => {
        expect(readFileSync('app/src/config.ts', 'utf8')).toContain(`'${OLD.toString()}'`);
    });
    it('version 2 is the current build and differs from version 1 for every contract', async () => {
        const Z = a(0);
        const sc = { $$type: 'SaleConfig' as const, seller: Z, nft: Z, collection: Z, price: 0n, feeBps: 0n, royaltyBps: 0n, royaltyAddr: Z, feeWallet: Z, maxPrice: 0n };
        const v2 = (await Sale.init(Z, 0n, sc)).code.hash().toString('hex');
        expect(SALE_CODE_HASHES[v2]).toBe(2);
        expect(SALE_CODE_HASHES[LIVE_V1.sale]).toBe(1);
        expect(DEAL_CODE_HASHES[LIVE_V1.deal]).toBe(1);
        expect(v2).not.toBe(LIVE_V1.sale);
    });
});

describe('contract versions: which registry deploys which code', () => {
    it('the version 1 registry is version 1 before and after the switch; the configured new one is version 2; others are nobody', () => {
        expect(registryVersion(OLD, OLD)).toBe(1);   // before the switch the build still points at it
        expect(registryVersion(OLD, NEW)).toBe(1);   // after: its trades still run
        expect(registryVersion(NEW, NEW)).toBe(2);
        expect(registryVersion(a(7), NEW)).toBe(null);
    });
    it('a trade address depends on the version: version 1 terms never give the version 2 address', async () => {
        const cfg = { $$type: 'OfferConfig' as const, buyer: a(1), nft: a(2), collection: a(3), price: toNano('1'), feeBps: 0n, royaltyBps: 0n, royaltyAddr: a(1), feeWallet: a(1), expiry: 100n };
        expect((await tradeAddress('offer', 1, OLD, 5n, cfg)).equals(await tradeAddress('offer', 2, OLD, 5n, cfg))).toBe(false);
    });
});

describe('contract versions: a version 1 contract reads with the current wrappers', () => {
    // The getters and stored data are unchanged, so the current wrapper reads an old contract's state.
    for (const kind of ['sale', 'offer', 'deal'] as const) {
        it(`${kind}: deployed from the version 1 code, getState answers and the address is the version 1 one`, async () => {
            const chain = await Blockchain.create();
            const reg = await chain.treasury('registry');
            const cfg: any = kind === 'sale'
                ? { $$type: 'SaleConfig', seller: a(1), nft: a(2), collection: a(3), price: toNano('5'), feeBps: 0n, royaltyBps: 0n, royaltyAddr: a(1), feeWallet: a(4), maxPrice: toNano('500') }
                : kind === 'offer'
                ? { $$type: 'OfferConfig', buyer: a(1), nft: a(2), collection: a(3), price: toNano('5'), feeBps: 0n, royaltyBps: 0n, royaltyAddr: a(1), feeWallet: a(4), expiry: 2000000000n }
                : { $$type: 'DealConfig', seller: a(1), buyer: a(5), nft: a(2), collection: a(3), price: toNano('5'), fee: 0n, royaltyBps: 0n, royaltyAddr: a(1), feeWallet: a(4), expiry: 2000000000n };
            const init = await tradeInit(kind, 1, reg.address, 9n, cfg);
            const addr = contractAddress(0, init);
            expect(addr.equals(await tradeAddress(kind, 1, reg.address, 9n, cfg))).toBe(true);
            // Deploy it exactly as the registry does: StateInit + a message from the registry (any body).
            await reg.send({ to: addr, value: toNano('1'), init, body: beginCell().storeUint(0, 32).storeStringTail('deploy').endCell(), bounce: false });
            const c = kind === 'sale' ? chain.openContract(Sale.fromAddress(addr)) : kind === 'offer' ? chain.openContract(Offer.fromAddress(addr)) : chain.openContract(Deal.fromAddress(addr));
            const st: any = await (c as any).getState();
            expect(st.registry.equals(reg.address)).toBe(true);
            expect(st.id).toBe(9n);
            expect(st.cfg.nft.equals(a(2))).toBe(true);
            expect((await chain.getContract(addr)).accountState?.type).toBe('active');
            const code = (await chain.getContract(addr)).accountState as any;
            expect(Cell.fromBoc(code.state.code.toBoc())[0].hash().toString('hex')).toBe(LIVE_V1[kind]);
        });
    }
});

describe('contract versions: chat server', () => {
    const COL = a(30);
    const fake = () => {
        const nfts = new Map<string, any>(), codes = new Map<string, string>(), sales = new Map<string, any>(), deals = new Map<string, any>();
        const reads: ChainReads = {
            nftData: async (x) => nfts.get(x.toRawString()) ?? null,
            nftAddressByIndex: async () => a(20),
            codeHash: async (x) => codes.get(x.toRawString()) ?? null,
            saleState: async (x) => sales.get(x.toRawString()) ?? null,
            dealState: async (x) => deals.get(x.toRawString()) ?? null,
            publicKey: async () => null,
        };
        return { nfts, codes, sales, deals, reads };
    };
    const sellerCfg = { $$type: 'SaleConfig' as const, seller: a(10), nft: a(20), collection: COL, price: toNano('5'), feeBps: 0n, royaltyBps: 0n, royaltyAddr: a(10), feeWallet: a(11), maxPrice: toNano('500') };
    const list = async (f: ReturnType<typeof fake>, ver: 1 | 2, registry: Address, codeVer: 1 | 2 = ver) => {
        const at = await tradeAddress('sale', ver, registry, 1n, sellerCfg);
        f.codes.set(at.toRawString(), codeVer === 1 ? LIVE_V1.sale : Object.keys(SALE_CODE_HASHES).find((h) => SALE_CODE_HASHES[h] === 2)!);
        f.sales.set(at.toRawString(), { registry, id: 1n, cfg: sellerCfg, deployed: true, active: true, closed: false, nftTo: null, price: sellerCfg.price });
        f.nfts.set(a(20).toRawString(), { index: 1n, collection: COL, owner: at });
        return at;
    };
    const chat = { nft: a(20).toRawString(), seller: a(10).toRawString(), buyer: a(12).toRawString() };
    it('after the switch, a seller with an open listing on the version 1 registry still counts as holding the item', async () => {
        const f = fake(); await list(f, 1, OLD);
        expect(await sellerStillHolds(f.reads, chat, NEW)).toBe(true);
        const r = await resolveItem(f.reads, a(20).toString(), { registry: NEW, collections: [COL] });
        expect(r.seller).toBe(a(10).toRawString());
    });
    it('a version 2 listing on the configured registry counts', async () => {
        const f = fake(); await list(f, 2, NEW);
        expect(await sellerStillHolds(f.reads, chat, NEW)).toBe(true);
    });
    it('version 1 code claiming the new registry, or version 2 code claiming the old one, is refused', async () => {
        const f1 = fake(); await list(f1, 1, NEW, 1);
        expect(await sellerStillHolds(f1.reads, chat, NEW)).toBe(false);
        const f2 = fake(); await list(f2, 2, OLD, 2);
        expect(await sellerStillHolds(f2.reads, chat, NEW)).toBe(false);
        await expect(resolveItem(f2.reads, a(20).toString(), { registry: NEW, collections: [COL] })).rejects.toThrow('Could not confirm this listing');
    });
    it('a listing that never went live (an item sent into it by mistake) does not make the lister its seller (8-AI whole-picture pass, 22 Dec 2026)', async () => {
        for (const ver of [1, 2] as const) {
            const f = fake(); const at = await list(f, ver, ver === 1 ? OLD : NEW);
            f.sales.set(at.toRawString(), { ...f.sales.get(at.toRawString()), active: false });
            expect(await sellerStillHolds(f.reads, chat, NEW)).toBe(false);
            await expect(resolveItem(f.reads, a(20).toString(), { registry: NEW, collections: [COL] })).rejects.toThrow('Could not confirm this listing');
        }
    });
    it('a registry that is neither is refused', async () => {
        const f = fake(); await list(f, 2, a(99));
        expect(await sellerStillHolds(f.reads, chat, NEW)).toBe(false);
    });
});

describe('item 78 review: pull-back and rescue in the app', () => {
    const my = readFileSync('app/src/ui/MyTrades.tsx', 'utf8');
    const ch = readFileSync('app/src/chain.ts', 'utf8');
    const rs = readFileSync('app/src/ui/Rescue.tsx', 'utf8');
    it('version 2 trades offer "Deliver it to me" only to the wallet on record (owedTo closed, strayFrom open); a failed read shows no button', () => {
        expect(ch).toContain('return s.s.closed ? await c.getOwedTo() : await c.getStrayFrom();');
        // Fresh state, a return on its way shows no button, and an unknown registry never falls back to the v1 rule.
        expect(ch).toContain('if (returning) return null;');
        expect(ch).toContain("if (ver !== 2) throw new Error('Not a trade of one of our registries.');");
        expect(my).toContain('return who?.equals(meA) ? i.c.address.toString() : null;');
        expect(my).toMatch(/catch \{ return null; \}\s+\/\/ could not read the record/);
    });
    it('a half-done listing whose item must be pulled back has no Finish button', () => {
        expect(my).toContain("...(stuck.includes(k) ? [] : [<button key=\"f\"");
    });
    it('the rescue page can return another item held by the trade (allowed at any time), and the trade\'s own item only under the contract rules', () => {
        expect(rs).toContain("res.own ? rescueRefusal(res.st, res.rec, res.here) : res.here ? null : 'The item is not in this trade contract.'");
        expect(rs).toContain('act(txRescueStray(again.st.s.registry, again.addr, again.nft, toA));');
    });
    it('the rescue page checks again right before preparing, drops answers for an old input, and needs the destination confirmed by hand', () => {
        expect(rs).toContain('const again = await readNow(res.addr, res.own ? null : res.nft);');
        expect(rs).toContain('if (n !== seq.current) return;');
        // Either form of the address (as wallets and Tonviewer show it), exactly 6 characters.
        expect(rs).toContain("const confirmed = !!full && typed.length === 6 && (typed === full.slice(-6) || typed === plain.slice(-6))");
        // The destination is checked again against the fresh read and against what it is on chain.
        expect(rs).toContain('const bad = rescueTargetRefusal(again.st.s.registry, again.addr, again.nft, toA) ?? await destinationContractRefusal(toA);');
        // Nothing the order is built from can be edited while it is being prepared.
        expect(rs).toContain('value={to} disabled={busy}');
        expect(rs).toContain('value={confirm} disabled={busy}');
        expect(ch).toContain("return knownContractRefusal(to, false, retired, hash, hash ? await knownCodes() : {});");
        expect(ch).toContain("if (registryVersion(to) !== null || retired.some((r) => r.equals(to))) return knownContractRefusal(to, true, retired, null, {});");
        // Checked as soon as it is typed too, and the same order is not offered twice by accident (round 2).
        expect(rs).toContain('const ready = !!res && !!res.rec && !refusal && !!toA && !target && destDone && !destBad && confirmed && destinationOk;');
        expect(rs).toContain('const destDone = !!dest && dest.to === full;');
        expect(rs).toContain("destinationContractRefusal(Address.parse(full)).then((bad) => { if (live) setDest({ to: full, bad }); }");
        expect(rs).toContain("() => { if (live) setDest({ to: full, bad: null }); }); // unknown: prepare checks again, fail-closed");
        expect(rs).toMatch(/act\(txRescueStray\(again\.st\.s\.registry, again\.addr, again\.nft, toA\)\);\n[^\n]*\n\s+setConfirm\(''\);/);
        expect(rs).not.toContain('ask Claude');
        expect(ch).toContain("if (registryVersion(registry) !== 2) throw new Error('Only a trade of the current contract version can be rescued here.');");
    });
    it('a wallet that sent an item to a trade it is not part of still finds its "Deliver it to me" button', () => {
        expect(my).toContain("const mineOrSent = (i: Item) => mine(i) || sent.has(i.c.address.toRawString());");
    });
    it('one older registry that fails to read does not stop the market, and holds back only its own scan point', () => {
        const app = readFileSync('app/src/App.tsx', 'utf8');
        expect(app).toContain('.catch(() => ({ children: [] as Child[], newestLt: prev.lt, gaps: prev.gaps, complete: false }));');
        expect(app).toContain("if (!missedRegs.has('current')) { newestLt.current = scan.newestLt; scanGaps.current = scan.gaps; }");
        // The saved copy is read with the version its registry deploys, never a default.
        expect(readFileSync('app/src/marketCache.ts', 'utf8')).not.toMatch(/ver: Version = 2/);
        expect(app).toContain('const snap = ver ? await decodeSnapshot(text, NETWORK, REGISTRY, ver) : null;');
    });
});

describe('item 78 review: version table and rescue destinations', () => {
    const { codeTable, knownContractRefusal, rescueTargetRefusal } = require('../app/src/contractVersions');
    const Z = new Address(0, Buffer.alloc(32));
    it('the six code hashes (three kinds, two versions) are all different, and a shared hash refuses to build', async () => {
        const kinds = ['sale', 'offer', 'deal'] as const;
        const hashes = [
            (await Sale.fromInit(Z, 0n, { $$type: 'SaleConfig', seller: Z, nft: Z, collection: Z, price: 0n, feeBps: 0n, royaltyBps: 0n, royaltyAddr: Z, feeWallet: Z, maxPrice: 0n })).init!.code.hash().toString('hex'),
            (await Offer.fromInit(Z, 0n, { $$type: 'OfferConfig', buyer: Z, nft: Z, collection: Z, price: 0n, feeBps: 0n, royaltyBps: 0n, royaltyAddr: Z, feeWallet: Z, expiry: 0n })).init!.code.hash().toString('hex'),
            (await Deal.fromInit(Z, 0n, { $$type: 'DealConfig', seller: Z, buyer: Z, nft: Z, collection: Z, price: 0n, fee: 0n, royaltyBps: 0n, royaltyAddr: Z, feeWallet: Z, expiry: 0n })).init!.code.hash().toString('hex'),
            ...kinds.map((k) => v1Hash(k)),
        ];
        expect(new Set(hashes).size).toBe(6);
        expect(() => codeTable(hashes.map((h, i) => [h, { kind: kinds[i % 3], ver: i < 3 ? 2 : 1 }]))).not.toThrow();
        expect(() => codeTable([[hashes[0], { kind: 'sale', ver: 2 }], [hashes[0], { kind: 'sale', ver: 1 }]])).toThrow('share one code hash');
    });
    it('the network-blind version 1 list is a documented known limit', () => {
        expect(readFileSync('scripts/contractVersions.ts', 'utf8')).toContain('KNOWN LIMIT (Low, accepted in the 8-AI review of item 78)');
        expect(readFileSync('chat-server/wrangler.toml', 'utf8')).toMatch(/TON_NETWORK = "mainnet"/);
    });
    it('a rescue never goes to the zero address, the trade, the registry or the item itself', () => {
        const reg = a(1), trade = a(2), nft = a(3), ok = a(4);
        expect(rescueTargetRefusal(reg, trade, nft, ok)).toBeNull();
        expect(rescueTargetRefusal(reg, trade, nft, Z)).toMatch(/zero address/);
        expect(rescueTargetRefusal(reg, trade, nft, trade)).toMatch(/trade contract/);
        expect(rescueTargetRefusal(reg, trade, nft, reg)).toMatch(/registry/);
        expect(rescueTargetRefusal(reg, trade, nft, nft)).toMatch(/item itself/);
        expect(rescueTargetRefusal(reg, trade, nft, new Address(-1, Buffer.alloc(32, 7)))).toMatch(/workchain 0/);
    });
    it('a rescue never goes to one of our registries (current, v1 or retired) or a genuine trade contract', () => {
        const to = a(8), retired = [a(9)], codes = { abc: { kind: 'sale', ver: 2 } };
        expect(knownContractRefusal(to, true, [], null, {})).toMatch(/registry/);                 // current or v1 registry
        expect(knownContractRefusal(a(9), false, retired, null, {})).toMatch(/registry/);         // a retired registry
        expect(knownContractRefusal(to, false, retired, 'abc', codes)).toMatch(/trade contract/);   // one of the six trade codes
        expect(knownContractRefusal(to, false, retired, 'def', codes)).toBeNull();                 // some other contract: proof covers it
        expect(knownContractRefusal(to, false, retired, null, codes)).toBeNull();                  // not active (a wallet not yet used)
        const cfg = readFileSync('app/src/config.ts', 'utf8');
        expect(cfg).toContain("? ['EQDgx_VvK8KsGBJ3w3safD1H8DPZp-uwK7gHbEanMwoW2_mR', ...LEGACY_REGISTRIES.map((r) => r.toString())] : [];");
        expect(readFileSync('scripts/contractVersions.ts', 'utf8')).toContain('(V1_REGISTRY_LIST in app/src/config.ts)');
    });
    it('the version 1 registry list is the same in the app, the scripts/chat server and the keeper config (8-AI whole-picture pass, 22 Dec 2026)', () => {
        const app = readFileSync('app/src/config.ts', 'utf8').match(/const V1_REGISTRY_LIST: string\[\] = NETWORK === 'mainnet' \? (\[[^\]]*\])/)![1];
        const appList = JSON.parse(app.replace(/'/g, '"')) as string[];
        const scripts = readFileSync('scripts/contractVersions.ts', 'utf8').match(/export const V1_REGISTRIES: Address\[\] = (\[[^\]]*\])/)![1];
        const scriptList = JSON.parse(scripts.replace(/'/g, '"')) as string[];
        const retired = JSON.parse(readFileSync('config/registry.mainnet.json', 'utf8')).retired as string[];
        const raw = (l: string[]) => l.map((x) => Address.parse(x).toRawString()).sort();
        expect(raw(appList)).toEqual(raw(scriptList));
        expect(raw(retired)).toEqual(raw(scriptList));
    });
    it('the older-registry sweep never runs the current registry a second time', () => {
        const y = readFileSync('.github/workflows/keeper.yml', 'utf8');
        expect(y).toContain("same = !!cur && Address.parse(a).equals(cur)");
        expect(y).toContain("::error::the current registry is also listed under retired: remove it from retired");
        expect(y).toMatch(/console\.log\(a\) \}"\) \|\| fail=1/);
    });
});
