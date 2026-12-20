import "./common";

// Private OTC escrow between two named wallets, with a deadline.
//
// - The seller is committed from creation (COMMITMENT is sent with the create).
// - The seller deposits the NFT; the buyer pays the price (+ commitment).
//   Deposits can arrive in either order; the second one settles the deal.
// - The buyer may commit first (DealCommit) to signal intent and lock in
//   the seller, then pay later before the deadline.
// - Cancel before the deadline: everything is returned. The canceller forfeits
//   its commitment to the other side only if the OTHER side has deposited
//   (seller forfeits if the buyer paid; a committed buyer forfeits if the
//   seller deposited the NFT). If neither deposited, nobody forfeits.
// - After the deadline anyone may close the deal: deposits go back to their
//   owners; a committed side that never deposited, while the other side did,
//   loses its commitment to the other side.
// - No platform fee unless the swap completes.

message(0x7a3e0301) DealCommit {
    queryId: Int as uint64;
}

message(0x7a3e0302) DealPay {
    queryId: Int as uint64;
    expectedPrice: Int as coins;
}

message(0x7a3e0303) DealClose {
    queryId: Int as uint64;
}

struct DealState {
    registry: Address;
    id: Int as uint64;
    cfg: DealConfig;
    deployed: Bool;
    sellerDeposited: Bool;
    buyerCommitted: Bool;
    buyerPaid: Bool;
    closed: Bool;
    nftTo: Address?;
    buyerExtra: Int;
}

contract Deal {
    registry: Address;
    id: Int as uint64;
    cfg: DealConfig;
    deployed: Bool = false;
    sellerDeposited: Bool = false;
    buyerCommitted: Bool = false;
    buyerPaid: Bool = false;
    closed: Bool = false;
    nftTo: Address? = null;          // who the NFT was sent to on closing (buyer, or seller after a deposit)
    strayFrom: Address? = null;      // sender of cfg.nft whose return may have failed (never the seller's deposit)
    nftRescued: Bool = false;        // the registry rescued cfg.nft out of here (8-AI round 3)
    returningTo: Address? = null;    // sender of cfg.nft whose return is in flight (recorded only if it bounces)
    returnSeq: Int as uint32 = 0;      // sequence number of the latest marked return
    owedTo: Address? = null;         // who RetryDelivery may still send cfg.nft to once closed (a bounced delivery/return); null = owed to nobody
    buyerExtra: Int as coins = 0;    // buyer's TON above what was required; always returned to the buyer

    init(registry: Address, id: Int, cfg: DealConfig) {
        self.registry = registry;
        self.id = id;
        self.cfg = cfg;
    }

    receive(msg: DeployChild) {
        require(sender() == self.registry, "Only registry");
        require(!self.deployed, "Already deployed");
        self.deployed = true;
    }

    fun isOpen(): Bool {
        return self.deployed && !self.closed && now() < self.cfg.expiry;
    }

    // Seller deposits the NFT (forward amount must cover the later NFT transfer).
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
        // The deposit must carry NFT_TRANSFER_VALUE (unlike Sale/Offer): if the buyer has
        // already paid, this deposit settles at once and its forward pays the delivery.
        // A smaller deposit is treated like any stray below (returned or kept), never lost
        // (8-AI whole-picture pass, 16 Dec 2026: intentional, unchanged from the live version).
        if (ctx.sender == self.cfg.nft && self.isOpen() && msg.prevOwner == self.cfg.seller
            && !self.sellerDeposited && ctx.value >= NFT_TRANSFER_VALUE) {
            self.sellerDeposited = true;
            self.strayFrom = null;
            self.returningTo = null;
            if (self.buyerPaid) {
                self.settle(msg.queryId);
            }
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

    receive(msg: DealCommit) {
        let ctx: Context = context();
        require(ctx.sender == self.cfg.buyer, "Only buyer");
        require(self.isOpen(), "Deal not open");
        require(!self.buyerCommitted, "Already committed");
        require(ctx.value >= COMMITMENT + COMMIT_GAS, "Not enough TON");
        self.buyerCommitted = true;
        self.addBuyerExtra(ctx.value - COMMITMENT - COMMIT_GAS);
    }

    // Overpayment is always the buyer's. A sizeable amount (e.g. a typo in the
    // amount) goes straight back instead of waiting for the deal to end; small
    // amounts are kept and returned with the buyer's final payout.
    fun addBuyerExtra(extra: Int) {
        if (extra > EXTRA_REFUND_NOW) {
            payTo(self.cfg.buyer, extra, "Overpayment returned");
        } else {
            self.buyerExtra = self.buyerExtra + extra;
        }
    }

    receive(msg: DealPay) {
        let ctx: Context = context();
        require(ctx.sender == self.cfg.buyer, "Only buyer");
        require(self.isOpen(), "Deal not open");
        require(!self.buyerPaid, "Already paid");
        require(msg.expectedPrice == self.cfg.price, "Price mismatch");
        let need: Int = self.cfg.price + TRADE_GAS;
        if (!self.buyerCommitted) {
            need = need + COMMITMENT;
        }
        require(ctx.value >= need, "Not enough TON");
        self.addBuyerExtra(ctx.value - need);
        self.buyerPaid = true;
        self.buyerCommitted = true;
        if (self.sellerDeposited) {
            self.settle(msg.queryId);
        }
    }

    receive(msg: DealClose) {
        let ctx: Context = context();
        require(self.deployed && !self.closed, "Deal not open");
        require(ctx.value >= ton("0.03"), "Attach more TON");
        if (now() >= self.cfg.expiry) {
            self.closeOut(ctx.sender, true, msg.queryId);
        } else {
            require(ctx.sender == self.cfg.seller || ctx.sender == self.cfg.buyer, "Only the parties can cancel");
            self.closeOut(ctx.sender, false, msg.queryId);
        }
    }

    fun settle(queryId: Int) {
        self.closed = true;
        self.nftTo = self.cfg.buyer;
        let price: Int = self.cfg.price;
        let royalty: Int = bpsOf(price, self.cfg.royaltyBps);
        let sellerAmount: Int = price - self.cfg.fee - royalty;

        self.startDelivery(self.cfg.buyer);
        payTo(self.cfg.feeWallet, self.cfg.fee, "Marketplace fee");
        payTo(self.cfg.royaltyAddr, royalty, "Royalty");
        payTo(self.cfg.seller, sellerAmount + COMMITMENT, "Deal completed");
        payTo(self.cfg.buyer, COMMITMENT + PAY_GAS_REFUND + self.buyerExtra, "Commitment returned");
        refundRest(self.cfg.seller, "Deal change");
    }

    fun closeOut(caller: Address, expired: Bool, queryId: Int) {
        self.closed = true;
        if (caller != self.cfg.seller && caller != self.cfg.buyer) {
            returnCallerGas(caller);   // first action: see common.tact
        }
        let seller: Address = self.cfg.seller;
        let buyer: Address = self.cfg.buyer;

        // 1. Deposits always go back to whoever put them in.
        if (self.sellerDeposited) {
            self.nftTo = seller;
            self.startDelivery(seller);
        } else {
            // No recorded deposit (Fix B, 16 Dec 2026): an NFT sent without a
            // notification is NOT handed to the seller, who may not own it. Only a
            // recorded stray sender may pull it back with RetryDelivery; otherwise it
            // is owed to nobody until the registry's owner rescues it (RescueStray).
            self.owedTo = self.strayFrom;
            self.strayFrom = null;
        }
        let toSeller: Int = 0;
        let toBuyer: Int = self.buyerExtra;
        if (self.buyerPaid) {
            toBuyer = toBuyer + self.cfg.price + PAY_GAS_REFUND;
        }

        // 2. Commitments. The seller is always committed (paid at creation).
        if (expired) {
            // A committed side that did not deposit, while the other side did, forfeits.
            if (!self.sellerDeposited && self.buyerPaid) {
                toBuyer = toBuyer + COMMITMENT;
            } else {
                toSeller = toSeller + COMMITMENT;
            }
            if (self.buyerCommitted) {
                if (!self.buyerPaid && self.sellerDeposited) {
                    toSeller = toSeller + COMMITMENT;
                } else {
                    toBuyer = toBuyer + COMMITMENT;
                }
            }
        } else if (caller == seller) {
            // Seller backs out before the deadline: forfeits its commitment
            // only if the buyer already paid. Otherwise each side gets its own back.
            if (self.buyerPaid) {
                toBuyer = toBuyer + COMMITMENT + COMMITMENT;
            } else {
                toSeller = toSeller + COMMITMENT;
                if (self.buyerCommitted) {
                    toBuyer = toBuyer + COMMITMENT;
                }
            }
        } else {
            // Buyer backs out before the deadline: a committed buyer forfeits
            // only if the seller already deposited the NFT. (The seller is always committed.)
            toSeller = toSeller + COMMITMENT;
            if (self.buyerCommitted) {
                if (self.sellerDeposited) {
                    toSeller = toSeller + COMMITMENT;
                } else {
                    toBuyer = toBuyer + COMMITMENT;
                }
            }
        }

        payTo(seller, toSeller, "Deal closed: refund");
        payTo(buyer, toBuyer, "Deal closed: refund");

        // Remaining gas money came mostly from the seller (creation + NFT forward).
        refundRest(seller, "Deal change");
    }

    // INVARIANT (8-AI review F11): at most one marked cfg.nft send is outstanding;
    // returningTo != null means it is in flight; strayFrom and returningTo are never
    // both set (we either hold cfg.nft or are sending it, never both). Messages from
    // cfg.nft to this contract arrive in the order cfg.nft sent them, so the in-flight
    // send's Excesses or bounce always lands before cfg.nft can arrive here again.
    // Closing does NOT wait for it (R5): its bounce still lands later in owedTo.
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
        // cfg.nft only when the contract owes it to nobody: never deposited, or already
        // delivered and then sent back here without a notification (Fix B, item C).
        if (msg.nft == self.cfg.nft) {
            require(!self.returnPending(), "Return in progress");
            require(self.closed && self.owedTo == null, "Not a stray");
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
                // paid for their return), never the trade's balance (8-AI F5).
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

    get fun state(): DealState {
        return DealState{
            registry: self.registry, id: self.id, cfg: self.cfg, deployed: self.deployed,
            sellerDeposited: self.sellerDeposited, buyerCommitted: self.buyerCommitted,
            buyerPaid: self.buyerPaid, closed: self.closed, nftTo: self.nftTo, buyerExtra: self.buyerExtra
        };
    }
}
