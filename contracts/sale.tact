import "./common";

// Fixed-price listing. Holds one NFT until it is bought or the seller cancels.
// Settlement is atomic: the NFT goes to the buyer and all payouts happen in
// the same transaction as the buyer's payment.

message(0x7a3e0101) Buy {
    queryId: Int as uint64;
    expectedPrice: Int as coins;   // protects the buyer from a last-second price change
}

message(0x7a3e0102) CancelSale {
    queryId: Int as uint64;
}

message(0x7a3e0103) ChangePrice {
    queryId: Int as uint64;
    newPrice: Int as coins;
}

struct SaleState {
    registry: Address;
    id: Int as uint64;
    cfg: SaleConfig;
    deployed: Bool;
    active: Bool;
    closed: Bool;
    nftTo: Address?;
    price: Int as coins;
}

contract Sale {
    registry: Address;
    id: Int as uint64;
    cfg: SaleConfig;
    deployed: Bool = false;  // set only by the registry: proves the contract is genuine
    active: Bool = false;    // the NFT has arrived and the listing is live
    closed: Bool = false;    // sold or cancelled; final
    nftTo: Address? = null;  // who the NFT was sent to on closing (buyer or seller)
    strayFrom: Address? = null;      // sender of cfg.nft whose return may have failed (never the active deposit)
    nftRescued: Bool = false;        // the registry rescued cfg.nft out of here (8-AI round 3)
    returningTo: Address? = null;    // sender of cfg.nft whose return is in flight (recorded only if it bounces)
    returnSeq: Int as uint32 = 0;      // sequence number of the latest marked return
    owedTo: Address? = null;         // who RetryDelivery may still send cfg.nft to once closed (a bounced delivery/return); null = owed to nobody
    // Current price. cfg (including cfg.price, the price at creation) never
    // changes, so the app can recompute this contract's address from
    // (registry, id, cfg) and reject look-alike copies.
    price: Int as coins;

    init(registry: Address, id: Int, cfg: SaleConfig) {
        self.registry = registry;
        self.id = id;
        self.cfg = cfg;
        self.price = cfg.price;
    }

    receive(msg: DeployChild) {
        require(sender() == self.registry, "Only registry");
        require(!self.deployed, "Already deployed");
        self.deployed = true;
    }

    receive(msg: OwnershipAssigned) {
        let ctx: Context = context();
        // The real NFT contract only sends this after an actual transfer, so it
        // is safe to let our own balance pay for processing it: otherwise a
        // tiny forward amount (e.g. 0.001 TON) runs out of gas and leaves the
        // NFT here with nothing recorded.
        if (ctx.sender == self.cfg.nft) {
            setGasLimit(NOTICE_GAS_LIMIT);
            // cfg.nft is here, so any earlier marked send of it is over: it can only come
            // back after it left us, and its bounce or Excesses arrives before this (same
            // sender, same receiver). This also releases the lock of an NFT that never
            // sends Excesses (8-AI review round 1, Perplexity F9/F3). A late receipt of
            // the old send can't clear a newer one: Excesses checks the current seq.
            // KNOWN LIMIT (8-AI round 2, ChatGPT): this needs our code to run. If an NFT
            // that never sends Excesses is ALSO sent back with a forward too small to buy
            // any gas, no code runs, the lock stays and the NFT stays here; that double
            // fault is documented, not handled.
            self.returningTo = null;
        }
        if (ctx.sender == self.cfg.nft && self.deployed && !self.active && !self.closed && msg.prevOwner == self.cfg.seller) {
            self.active = true;
            self.strayFrom = null;
            self.returningTo = null;
            return;
        }
        // Anything else: give it back. Our own NFT (cfg.nft) sent with too
        // little value to pay for the return is KEPT instead, and its sender
        // recorded, so the record always means "we hold this sender's NFT" and
        // RetryDelivery can only ever return it to them.
        // Also kept (never auto-returned) if the contract was never set up by the
        // registry (defence only, 8-AI review F3, 16 Dec 2026).
        // After a rescue of cfg.nft (8-AI round 3, ChatGPT): this notice may be a late
        // one for the copy that was rescued away (the rescue and the notice come from
        // different senders, so no order). A return of it would bounce and record a
        // false owedTo. So nothing is returned or recorded: the value goes back to the
        // sender, and a copy that really is here stays owed to nobody (RescueStray).
        if (ctx.sender == self.cfg.nft && self.nftRescued) {
            send(SendParameters{ to: msg.prevOwner, value: 0, mode: SendRemainingValue | SendIgnoreErrors, bounce: false, body: "NFT not returned: ask support".asComment() });
            return;
        }
        if (ctx.sender == self.cfg.nft && (ctx.value < RETURN_MIN || !self.deployed)) {
            self.keepStray(msg.prevOwner);
            return;
        }
        if (ctx.sender == self.cfg.nft) {
            // Remember who sent it: if the NFT refuses this return and it bounces,
            // the bounce handler records them, so RetryDelivery returns it to them.
            // STRICT (no SendIgnoreErrors, 8-AI review F2): if the return can't be paid
            // the whole transaction rolls back and the NFT is simply unrecorded (owed to
            // nobody, RescueStray after close); a dropped send with returningTo set
            // would instead block RetryDelivery and RescueStray forever.
            self.returningTo = msg.prevOwner;
            self.returnSeq = (self.returnSeq + 1) % 4294967296;
            sendMarkedReturnStrict(ctx.sender, msg.prevOwner, self.returnSeq);
            return;
        }
        returnNft(ctx.sender, msg.queryId, msg.prevOwner);
    }

    receive(msg: Buy) {
        let ctx: Context = context();
        require(self.deployed && self.active && !self.closed, "Not for sale");
        // A masterchain buyer could never receive the NFT (8-AI review F1).
        requireBasechain(ctx.sender);
        require(msg.expectedPrice == self.price, "Price changed");
        require(ctx.value >= self.price + TRADE_GAS, "Not enough TON");

        self.closed = true;
        self.active = false;
        self.nftTo = ctx.sender;

        let price: Int = self.price;
        let fee: Int = bpsOf(price, self.cfg.feeBps);
        let royalty: Int = bpsOf(price, self.cfg.royaltyBps);
        let sellerAmount: Int = price - fee - royalty;

        self.startDelivery(ctx.sender);
        payTo(self.cfg.feeWallet, fee, "Marketplace fee");
        payTo(self.cfg.royaltyAddr, royalty, "Royalty");
        payTo(self.cfg.seller, sellerAmount, "Sale proceeds");
        refundRest(ctx.sender, "Purchase change");
    }

    receive(msg: CancelSale) {
        let ctx: Context = context();
        require(ctx.sender == self.cfg.seller, "Only seller");
        require(self.deployed, "Not deployed");
        require(!self.closed, "Closed");
        // Only a delivery (active listing) needs the balance check.
        require(!self.active || myBalance() >= NFT_TRANSFER_VALUE + MIN_RESERVE + ton("0.03"), "Attach more TON");

        if (self.returnPending()) {
            // A return of an unexpected NFT is unresolved: close the listing and refund
            // the seller, but do not touch the NFT (never active, so it is not the
            // seller's). If that return bounces, its sender is recorded as owedTo.
            // strayFrom is null here (invariant); moved anyway, defence only (8-AI F8).
            self.closed = true;
            if (self.strayFrom != null) {
                self.owedTo = self.strayFrom;
                self.strayFrom = null;
            }
            refundRest(self.cfg.seller, "Listing cancelled");
            return;
        }
        self.closed = true;
        if (self.active) {
            // The seller's own deposit (it arrived with their notification): back to them.
            self.active = false;
            self.nftTo = self.cfg.seller;
            self.startDelivery(self.cfg.seller);
        } else if (self.strayFrom != null) {
            // Never active: an NFT we hold belongs to whoever sent it. It is now owed to
            // them and they pull it with RetryDelivery, paying the gas themselves, as in
            // Deal and Offer (8-AI review F8): the seller doesn't pay for a stranger's NFT.
            self.owedTo = self.strayFrom;
            self.strayFrom = null;
        }
        // Never active and nothing recorded (Fix B, 16 Dec 2026): an NFT that arrived
        // without a notification is NOT handed to the lister, who may not own it.
        // It stays here, owed to nobody, until the registry's owner returns it to
        // its real previous owner with RescueStray.
        refundRest(self.cfg.seller, "Listing cancelled");
    }

    receive(msg: ChangePrice) {
        let ctx: Context = context();
        require(ctx.sender == self.cfg.seller, "Only seller");
        require(self.deployed && !self.closed, "Closed");
        require(msg.newPrice >= MIN_PRICE, "Price too low");
        require(self.cfg.maxPrice == 0 || msg.newPrice <= self.cfg.maxPrice, "Price above cap");
        self.price = msg.newPrice;
        send(SendParameters{ to: ctx.sender, value: 0, mode: SendRemainingValue | SendIgnoreErrors, bounce: false, body: "Price updated".asComment() });
    }

    // INVARIANT (8-AI review F11): at most one marked cfg.nft send is outstanding;
    // returningTo != null means it is in flight; strayFrom and returningTo are never
    // both set (we either hold cfg.nft or are sending it, never both). Messages from
    // cfg.nft to this contract arrive in the order cfg.nft sent them, so the in-flight
    // send's Excesses or bounce always lands before cfg.nft can arrive here again.
    // A marked return of an unexpected cfg.nft is unresolved until its Excesses
    // receipt (delivered) or its bounce (refused, sender recorded) arrives. Until
    // then nobody may move cfg.nft, so it can only ever go back to its sender
    // (ChatGPT, round 7). No record is guessed (audit round 4); no timeout.
    fun returnPending(): Bool {
        return self.returningTo != null;
    }

    // Send cfg.nft out at a close (item C, 16 Dec 2026), marked like a return: the
    // recipient is on record (returningTo) until the NFT confirms delivery (Excesses:
    // the contract then owes it to nobody) or refuses it (bounce: owedTo = recipient,
    // so RetryDelivery can try again). Nothing else may move cfg.nft meanwhile.
    fun startDelivery(to: Address) {
        require(!self.returnPending(), "Return in progress");   // callers guarantee it (8-AI F9)
        self.owedTo = null;
        self.returningTo = to;
        self.returnSeq = (self.returnSeq + 1) % 4294967296;
        sendMarkedDelivery(self.cfg.nft, to, self.returnSeq);
    }

    // A closed contract cannot already hold cfg.nft for someone else when it
    // receives it (nobody can send an NFT the contract owns), so the sender is
    // the rightful recipient: owedTo. Before closing, it is kept apart in strayFrom.
    fun keepStray(sender: Address) {
        if (self.closed) {
            self.owedTo = sender;
        } else {
            self.strayFrom = sender;
        }
    }

    // The NFT confirms our marked return was delivered: the return is over, and the
    // leftover gas belongs to whoever sent the NFT. Only the real NFT can send this,
    // and only for a transfer that succeeded, so clearing on it is always correct.
    receive(msg: Excesses) {
        if (sender() == self.cfg.nft && msg.queryId == markedQueryId(self.returnSeq) && self.returningTo != null) {
            // Only the real NFT can confirm our own transfer: our balance may pay
            // for clearing the lock even if the receipt carries almost no value.
            setGasLimit(NOTICE_GAS_LIMIT);
            let to: Address = self.returningTo!!;
            self.returningTo = null;
            send(SendParameters{ to: to, value: 0, mode: SendRemainingValue | SendIgnoreErrors, bounce: false, body: "NFT transfer: gas change".asComment() });
        }
    }

    receive(msg: RetryDelivery) {
        require(context().value >= RETRY_GAS, "Not enough TON");
        require(!self.returnPending(), "Return in progress, try again shortly");
        if (!self.closed && self.strayFrom != null) {
            // A stray we hold while the trade is open: return it now. Safe while
            // open because no deposit of cfg.nft can arrive while we hold it.
            // Sent as a MARKED return, exactly like OwnershipAssigned's: the owner
            // stays on record (returningTo) until the NFT confirms delivery
            // (Excesses) or refuses it (bounce puts them back via keepStray).
            // An unmarked transfer here lost the owner's record when it bounced,
            // and the trade could then hand the NFT to the lister.
            let to: Address = self.strayFrom!!;
            self.strayFrom = null;
            self.returningTo = to;
            self.returnSeq = (self.returnSeq + 1) % 4294967296;
            sendMarkedReturnStrict(self.cfg.nft, to, self.returnSeq);
            return;
        }
        // Closed: only to whoever the contract still owes cfg.nft (a delivery or return
        // that bounced). Marked, so a second bounce keeps them on record.
        require(self.closed && self.owedTo != null, "Nothing to deliver");
        let owed: Address = self.owedTo!!;
        self.owedTo = null;
        self.returningTo = owed;
        self.returnSeq = (self.returnSeq + 1) % 4294967296;
        sendMarkedReturnStrict(self.cfg.nft, owed, self.returnSeq);
    }

    receive(msg: RescueStray) {
        require(sender() == self.registry, "Only registry");
        require(context().value >= RETRY_GAS, "Not enough TON");
        // Any other NFT is never part of the trade: rescuable at any time (8-AI F6).
        // cfg.nft only when the contract owes it to nobody: never activated, or already
        // delivered and then sent back here without a notification (Fix B, item C).
        if (msg.nft == self.cfg.nft) {
            require(!self.returnPending(), "Return in progress");
            // Also while the listing is still open but was never activated: a Sale has no
            // expiry, so a lister who never cancels could otherwise trap an NFT that
            // arrived with no (or an unpaid) notification forever (8-AI round 1, ChatGPT).
            // Never while active: then cfg.nft is the seller's live deposit.
            require(!self.active && self.strayFrom == null && self.owedTo == null, "Not a stray");
            if (!self.closed) {
                // Rescuing from an open listing CLOSES it (8-AI round 2, Perplexity): the
                // seller's real deposit may be on its way with its notification still in
                // flight (different senders, no order). Closed, that late notification can
                // never activate a listing whose NFT has gone, so nobody can Buy nothing.
                self.closed = true;
                self.nftRescued = true;
                sendNftWithValue(msg.nft, msg.queryId, msg.to);
                refundRest(self.cfg.seller, "Listing closed");
                return;
            }
            self.nftRescued = true;
        }
        sendNftWithValue(msg.nft, msg.queryId, msg.to);
    }

    // Only our marked cfg.nft sends are handled (8-AI review F4). Any other bounce
    // (a refused RescueStray, a foreign NFT's return) just leaves its value here.
    // Tact has already skipped the 0xFFFFFFFF bounce prefix before this runs.
    bounced(msg: Slice) {
        // Our return of an unexpected cfg.nft was refused: we still hold it, so
        // record its sender (the only one RetryDelivery may then send it to).
        if (sender() == self.cfg.nft && self.returningTo != null && isMarkedReturn(msg, self.returnSeq)) {
            // Only the real NFT can bounce our own transfer, so our balance may pay
            // for recording it even if the bounce carries almost no value (DeepSeek B1).
            setGasLimit(NOTICE_GAS_LIMIT);
            let to: Address = self.returningTo!!;
            self.keepStray(to);
            self.returningTo = null;
            if (self.closed) {
                // A closed trade keeps nothing but its reserve: the bounced gas goes on
                // to whoever the NFT is now owed to (they need it to pull the NFT).
                refundRest(to, "Returned gas");
            } else {
                // Open: pass on only this bounce's own value to the NFT's owner (it was
                // paid for their return), never the listing's balance (8-AI F5).
                send(SendParameters{ to: to, value: 0, mode: SendRemainingValue | SendIgnoreErrors, bounce: false, body: "Returned gas".asComment() });
            }
        }
    }

    // Who RetryDelivery may still send cfg.nft to once closed (null = owed to nobody:
    // delivered, or never deposited, so only RescueStray can move a copy found here).
    get fun owedTo(): Address? {
        return self.owedTo;
    }

    // Who a marked cfg.nft send is in flight to (null = none): "return in progress" (F10).
    get fun returningTo(): Address? {
        return self.returningTo;
    }

    // Who sent the cfg.nft this OPEN trade holds as a stray (null = none) (F10).
    // True once the registry rescued cfg.nft out of here: a dead contract whose later
    // cfg.nft arrivals are never auto-returned, only rescued (8-AI round 4, Info).
    get fun nftRescued(): Bool {
        return self.nftRescued;
    }

    get fun strayFrom(): Address? {
        return self.strayFrom;
    }

    get fun state(): SaleState {
        return SaleState{ registry: self.registry, id: self.id, cfg: self.cfg, deployed: self.deployed, active: self.active, closed: self.closed, nftTo: self.nftTo, price: self.price };
    }
}
