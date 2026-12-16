import "./common";

// Offer on a specific NFT. Holds the buyer's TON. The owner accepts by sending
// that exact NFT here before expiry; the swap and payouts happen atomically.

message(0x7a3e0201) CloseOffer {
    queryId: Int as uint64;
}

struct OfferState {
    registry: Address;
    id: Int as uint64;
    cfg: OfferConfig;
    deployed: Bool;
    closed: Bool;
    nftTo: Address?;
}

contract Offer {
    registry: Address;
    id: Int as uint64;
    cfg: OfferConfig;
    deployed: Bool = false;
    closed: Bool = false;
    nftTo: Address? = null;  // the buyer, once the offer is accepted
    strayFrom: Address? = null;      // sender of cfg.nft whose return may have failed
    returningTo: Address? = null;    // sender of cfg.nft whose return is in flight (recorded only if it bounces)
    returnSeq: Int as uint32 = 0;      // sequence number of the latest marked return
    owedTo: Address? = null;         // who RetryDelivery may still send cfg.nft to once closed (a bounced delivery/return); null = owed to nobody

    init(registry: Address, id: Int, cfg: OfferConfig) {
        self.registry = registry;
        self.id = id;
        self.cfg = cfg;
    }

    receive(msg: DeployChild) {
        require(sender() == self.registry, "Only registry");
        require(!self.deployed, "Already deployed");
        self.deployed = true;
    }

    // Accepting the offer = sending the NFT here.
    receive(msg: OwnershipAssigned) {
        let ctx: Context = context();
        // The real NFT contract only sends this after an actual transfer, so it
        // is safe to let our own balance pay for processing it: otherwise a
        // tiny forward amount (e.g. 0.001 TON) runs out of gas and leaves the
        // NFT here with nothing recorded.
        if (ctx.sender == self.cfg.nft) {
            setGasLimit(NOTICE_GAS_LIMIT);
        }
        if (ctx.sender == self.cfg.nft && self.deployed && !self.closed && now() < self.cfg.expiry) {
            self.closed = true;
            self.nftTo = self.cfg.buyer;
            let price: Int = self.cfg.price;
            let fee: Int = bpsOf(price, self.cfg.feeBps);
            let royalty: Int = bpsOf(price, self.cfg.royaltyBps);
            let sellerAmount: Int = price - fee - royalty;

            self.startDelivery(self.cfg.buyer);
            payTo(self.cfg.feeWallet, fee, "Marketplace fee");
            payTo(self.cfg.royaltyAddr, royalty, "Royalty");
            payTo(msg.prevOwner, sellerAmount + ctx.value, "Offer accepted");
            refundRest(self.cfg.buyer, "Offer change");
            return;
        }
        // Anything else: give it back. Our own NFT (cfg.nft) sent with too
        // little value to pay for the return is KEPT instead, and its sender
        // recorded, so the record always means "we hold this sender's NFT" and
        // RetryDelivery can only ever return it to them.
        if (ctx.sender == self.cfg.nft && ctx.value < RETURN_MIN) {
            self.keepStray(msg.prevOwner);
            return;
        }
        if (ctx.sender == self.cfg.nft) {
            // Remember who sent it: if the NFT refuses this return and it bounces,
            // the bounce handler records them, so RetryDelivery returns it to them.
            self.returningTo = msg.prevOwner;
            self.returnSeq = (self.returnSeq + 1) % 4294967296;
            sendMarkedReturn(ctx.sender, msg.prevOwner, self.returnSeq);
            return;
        }
        returnNft(ctx.sender, msg.queryId, msg.prevOwner);
    }

    // Buyer can withdraw any time before acceptance; anyone can trigger the
    // refund after expiry (funds only ever go back to the buyer).
    receive(msg: CloseOffer) {
        require(self.deployed, "Not deployed");
        require(!self.closed, "Closed");
        require(sender() == self.cfg.buyer || now() >= self.cfg.expiry, "Only buyer before expiry");
        self.closed = true;
        self.owedTo = self.strayFrom;   // usually null; set only if a returned NFT may still be here
        self.strayFrom = null;
        if (sender() != self.cfg.buyer) {
            returnCallerGas(sender());
        }
        refundRest(self.cfg.buyer, "Offer refunded");
    }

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

    // After a refund (offer never accepted), even cfg.nft is a stray: it can
    // only be here if its owner sent it without a notification.
    receive(msg: RescueStray) {
        require(sender() == self.registry, "Only registry");
        require(!self.returnPending(), "Return in progress");   // ChatGPT A-02 / DeepSeek C
        require(self.closed && (msg.nft != self.cfg.nft || self.owedTo == null), "Not a stray");
        sendNftWithValue(msg.nft, msg.queryId, msg.to);
    }

    // Only NFT transfers can bounce (failed delivery, retries, rescues).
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
            }
            return;
        }
        if (self.closed) {
            refundRest(self.cfg.buyer, "Returned gas");
        }
    }

    // Who RetryDelivery may still send cfg.nft to once closed (null = owed to nobody:
    // delivered, or never deposited, so only RescueStray can move a copy found here).
    get fun owedTo(): Address? {
        return self.owedTo;
    }

    get fun state(): OfferState {
        return OfferState{ registry: self.registry, id: self.id, cfg: self.cfg, deployed: self.deployed, closed: self.closed, nftTo: self.nftTo };
    }
}
