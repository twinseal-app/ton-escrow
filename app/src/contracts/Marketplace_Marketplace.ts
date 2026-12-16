import {
    Cell,
    Slice,
    Address,
    Builder,
    beginCell,
    ComputeError,
    TupleItem,
    TupleReader,
    Dictionary,
    contractAddress,
    address,
    ContractProvider,
    Sender,
    Contract,
    ContractABI,
    ABIType,
    ABIGetter,
    ABIReceiver,
    TupleBuilder,
    DictionaryValue
} from '@ton/core';

export type DataSize = {
    $$type: 'DataSize';
    cells: bigint;
    bits: bigint;
    refs: bigint;
}

export function storeDataSize(src: DataSize) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeInt(src.cells, 257);
        b_0.storeInt(src.bits, 257);
        b_0.storeInt(src.refs, 257);
    };
}

export function loadDataSize(slice: Slice) {
    const sc_0 = slice;
    const _cells = sc_0.loadIntBig(257);
    const _bits = sc_0.loadIntBig(257);
    const _refs = sc_0.loadIntBig(257);
    return { $$type: 'DataSize' as const, cells: _cells, bits: _bits, refs: _refs };
}

export function loadTupleDataSize(source: TupleReader) {
    const _cells = source.readBigNumber();
    const _bits = source.readBigNumber();
    const _refs = source.readBigNumber();
    return { $$type: 'DataSize' as const, cells: _cells, bits: _bits, refs: _refs };
}

export function loadGetterTupleDataSize(source: TupleReader) {
    const _cells = source.readBigNumber();
    const _bits = source.readBigNumber();
    const _refs = source.readBigNumber();
    return { $$type: 'DataSize' as const, cells: _cells, bits: _bits, refs: _refs };
}

export function storeTupleDataSize(source: DataSize) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.cells);
    builder.writeNumber(source.bits);
    builder.writeNumber(source.refs);
    return builder.build();
}

export function dictValueParserDataSize(): DictionaryValue<DataSize> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDataSize(src)).endCell());
        },
        parse: (src) => {
            return loadDataSize(src.loadRef().beginParse());
        }
    }
}

export type SignedBundle = {
    $$type: 'SignedBundle';
    signature: Buffer;
    signedData: Slice;
}

export function storeSignedBundle(src: SignedBundle) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeBuffer(src.signature);
        b_0.storeBuilder(src.signedData.asBuilder());
    };
}

export function loadSignedBundle(slice: Slice) {
    const sc_0 = slice;
    const _signature = sc_0.loadBuffer(64);
    const _signedData = sc_0;
    return { $$type: 'SignedBundle' as const, signature: _signature, signedData: _signedData };
}

export function loadTupleSignedBundle(source: TupleReader) {
    const _signature = source.readBuffer();
    const _signedData = source.readCell().asSlice();
    return { $$type: 'SignedBundle' as const, signature: _signature, signedData: _signedData };
}

export function loadGetterTupleSignedBundle(source: TupleReader) {
    const _signature = source.readBuffer();
    const _signedData = source.readCell().asSlice();
    return { $$type: 'SignedBundle' as const, signature: _signature, signedData: _signedData };
}

export function storeTupleSignedBundle(source: SignedBundle) {
    const builder = new TupleBuilder();
    builder.writeBuffer(source.signature);
    builder.writeSlice(source.signedData.asCell());
    return builder.build();
}

export function dictValueParserSignedBundle(): DictionaryValue<SignedBundle> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSignedBundle(src)).endCell());
        },
        parse: (src) => {
            return loadSignedBundle(src.loadRef().beginParse());
        }
    }
}

export type StateInit = {
    $$type: 'StateInit';
    code: Cell;
    data: Cell;
}

export function storeStateInit(src: StateInit) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeRef(src.code);
        b_0.storeRef(src.data);
    };
}

export function loadStateInit(slice: Slice) {
    const sc_0 = slice;
    const _code = sc_0.loadRef();
    const _data = sc_0.loadRef();
    return { $$type: 'StateInit' as const, code: _code, data: _data };
}

export function loadTupleStateInit(source: TupleReader) {
    const _code = source.readCell();
    const _data = source.readCell();
    return { $$type: 'StateInit' as const, code: _code, data: _data };
}

export function loadGetterTupleStateInit(source: TupleReader) {
    const _code = source.readCell();
    const _data = source.readCell();
    return { $$type: 'StateInit' as const, code: _code, data: _data };
}

export function storeTupleStateInit(source: StateInit) {
    const builder = new TupleBuilder();
    builder.writeCell(source.code);
    builder.writeCell(source.data);
    return builder.build();
}

export function dictValueParserStateInit(): DictionaryValue<StateInit> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeStateInit(src)).endCell());
        },
        parse: (src) => {
            return loadStateInit(src.loadRef().beginParse());
        }
    }
}

export type Context = {
    $$type: 'Context';
    bounceable: boolean;
    sender: Address;
    value: bigint;
    raw: Slice;
}

export function storeContext(src: Context) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeBit(src.bounceable);
        b_0.storeAddress(src.sender);
        b_0.storeInt(src.value, 257);
        b_0.storeRef(src.raw.asCell());
    };
}

export function loadContext(slice: Slice) {
    const sc_0 = slice;
    const _bounceable = sc_0.loadBit();
    const _sender = sc_0.loadAddress();
    const _value = sc_0.loadIntBig(257);
    const _raw = sc_0.loadRef().asSlice();
    return { $$type: 'Context' as const, bounceable: _bounceable, sender: _sender, value: _value, raw: _raw };
}

export function loadTupleContext(source: TupleReader) {
    const _bounceable = source.readBoolean();
    const _sender = source.readAddress();
    const _value = source.readBigNumber();
    const _raw = source.readCell().asSlice();
    return { $$type: 'Context' as const, bounceable: _bounceable, sender: _sender, value: _value, raw: _raw };
}

export function loadGetterTupleContext(source: TupleReader) {
    const _bounceable = source.readBoolean();
    const _sender = source.readAddress();
    const _value = source.readBigNumber();
    const _raw = source.readCell().asSlice();
    return { $$type: 'Context' as const, bounceable: _bounceable, sender: _sender, value: _value, raw: _raw };
}

export function storeTupleContext(source: Context) {
    const builder = new TupleBuilder();
    builder.writeBoolean(source.bounceable);
    builder.writeAddress(source.sender);
    builder.writeNumber(source.value);
    builder.writeSlice(source.raw.asCell());
    return builder.build();
}

export function dictValueParserContext(): DictionaryValue<Context> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeContext(src)).endCell());
        },
        parse: (src) => {
            return loadContext(src.loadRef().beginParse());
        }
    }
}

export type SendParameters = {
    $$type: 'SendParameters';
    mode: bigint;
    body: Cell | null;
    code: Cell | null;
    data: Cell | null;
    value: bigint;
    to: Address;
    bounce: boolean;
}

export function storeSendParameters(src: SendParameters) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeInt(src.mode, 257);
        if (src.body !== null && src.body !== undefined) { b_0.storeBit(true).storeRef(src.body); } else { b_0.storeBit(false); }
        if (src.code !== null && src.code !== undefined) { b_0.storeBit(true).storeRef(src.code); } else { b_0.storeBit(false); }
        if (src.data !== null && src.data !== undefined) { b_0.storeBit(true).storeRef(src.data); } else { b_0.storeBit(false); }
        b_0.storeInt(src.value, 257);
        b_0.storeAddress(src.to);
        b_0.storeBit(src.bounce);
    };
}

export function loadSendParameters(slice: Slice) {
    const sc_0 = slice;
    const _mode = sc_0.loadIntBig(257);
    const _body = sc_0.loadBit() ? sc_0.loadRef() : null;
    const _code = sc_0.loadBit() ? sc_0.loadRef() : null;
    const _data = sc_0.loadBit() ? sc_0.loadRef() : null;
    const _value = sc_0.loadIntBig(257);
    const _to = sc_0.loadAddress();
    const _bounce = sc_0.loadBit();
    return { $$type: 'SendParameters' as const, mode: _mode, body: _body, code: _code, data: _data, value: _value, to: _to, bounce: _bounce };
}

export function loadTupleSendParameters(source: TupleReader) {
    const _mode = source.readBigNumber();
    const _body = source.readCellOpt();
    const _code = source.readCellOpt();
    const _data = source.readCellOpt();
    const _value = source.readBigNumber();
    const _to = source.readAddress();
    const _bounce = source.readBoolean();
    return { $$type: 'SendParameters' as const, mode: _mode, body: _body, code: _code, data: _data, value: _value, to: _to, bounce: _bounce };
}

export function loadGetterTupleSendParameters(source: TupleReader) {
    const _mode = source.readBigNumber();
    const _body = source.readCellOpt();
    const _code = source.readCellOpt();
    const _data = source.readCellOpt();
    const _value = source.readBigNumber();
    const _to = source.readAddress();
    const _bounce = source.readBoolean();
    return { $$type: 'SendParameters' as const, mode: _mode, body: _body, code: _code, data: _data, value: _value, to: _to, bounce: _bounce };
}

export function storeTupleSendParameters(source: SendParameters) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.mode);
    builder.writeCell(source.body);
    builder.writeCell(source.code);
    builder.writeCell(source.data);
    builder.writeNumber(source.value);
    builder.writeAddress(source.to);
    builder.writeBoolean(source.bounce);
    return builder.build();
}

export function dictValueParserSendParameters(): DictionaryValue<SendParameters> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSendParameters(src)).endCell());
        },
        parse: (src) => {
            return loadSendParameters(src.loadRef().beginParse());
        }
    }
}

export type MessageParameters = {
    $$type: 'MessageParameters';
    mode: bigint;
    body: Cell | null;
    value: bigint;
    to: Address;
    bounce: boolean;
}

export function storeMessageParameters(src: MessageParameters) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeInt(src.mode, 257);
        if (src.body !== null && src.body !== undefined) { b_0.storeBit(true).storeRef(src.body); } else { b_0.storeBit(false); }
        b_0.storeInt(src.value, 257);
        b_0.storeAddress(src.to);
        b_0.storeBit(src.bounce);
    };
}

export function loadMessageParameters(slice: Slice) {
    const sc_0 = slice;
    const _mode = sc_0.loadIntBig(257);
    const _body = sc_0.loadBit() ? sc_0.loadRef() : null;
    const _value = sc_0.loadIntBig(257);
    const _to = sc_0.loadAddress();
    const _bounce = sc_0.loadBit();
    return { $$type: 'MessageParameters' as const, mode: _mode, body: _body, value: _value, to: _to, bounce: _bounce };
}

export function loadTupleMessageParameters(source: TupleReader) {
    const _mode = source.readBigNumber();
    const _body = source.readCellOpt();
    const _value = source.readBigNumber();
    const _to = source.readAddress();
    const _bounce = source.readBoolean();
    return { $$type: 'MessageParameters' as const, mode: _mode, body: _body, value: _value, to: _to, bounce: _bounce };
}

export function loadGetterTupleMessageParameters(source: TupleReader) {
    const _mode = source.readBigNumber();
    const _body = source.readCellOpt();
    const _value = source.readBigNumber();
    const _to = source.readAddress();
    const _bounce = source.readBoolean();
    return { $$type: 'MessageParameters' as const, mode: _mode, body: _body, value: _value, to: _to, bounce: _bounce };
}

export function storeTupleMessageParameters(source: MessageParameters) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.mode);
    builder.writeCell(source.body);
    builder.writeNumber(source.value);
    builder.writeAddress(source.to);
    builder.writeBoolean(source.bounce);
    return builder.build();
}

export function dictValueParserMessageParameters(): DictionaryValue<MessageParameters> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeMessageParameters(src)).endCell());
        },
        parse: (src) => {
            return loadMessageParameters(src.loadRef().beginParse());
        }
    }
}

export type DeployParameters = {
    $$type: 'DeployParameters';
    mode: bigint;
    body: Cell | null;
    value: bigint;
    bounce: boolean;
    init: StateInit;
}

export function storeDeployParameters(src: DeployParameters) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeInt(src.mode, 257);
        if (src.body !== null && src.body !== undefined) { b_0.storeBit(true).storeRef(src.body); } else { b_0.storeBit(false); }
        b_0.storeInt(src.value, 257);
        b_0.storeBit(src.bounce);
        b_0.store(storeStateInit(src.init));
    };
}

export function loadDeployParameters(slice: Slice) {
    const sc_0 = slice;
    const _mode = sc_0.loadIntBig(257);
    const _body = sc_0.loadBit() ? sc_0.loadRef() : null;
    const _value = sc_0.loadIntBig(257);
    const _bounce = sc_0.loadBit();
    const _init = loadStateInit(sc_0);
    return { $$type: 'DeployParameters' as const, mode: _mode, body: _body, value: _value, bounce: _bounce, init: _init };
}

export function loadTupleDeployParameters(source: TupleReader) {
    const _mode = source.readBigNumber();
    const _body = source.readCellOpt();
    const _value = source.readBigNumber();
    const _bounce = source.readBoolean();
    const _init = loadTupleStateInit(source);
    return { $$type: 'DeployParameters' as const, mode: _mode, body: _body, value: _value, bounce: _bounce, init: _init };
}

export function loadGetterTupleDeployParameters(source: TupleReader) {
    const _mode = source.readBigNumber();
    const _body = source.readCellOpt();
    const _value = source.readBigNumber();
    const _bounce = source.readBoolean();
    const _init = loadGetterTupleStateInit(source);
    return { $$type: 'DeployParameters' as const, mode: _mode, body: _body, value: _value, bounce: _bounce, init: _init };
}

export function storeTupleDeployParameters(source: DeployParameters) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.mode);
    builder.writeCell(source.body);
    builder.writeNumber(source.value);
    builder.writeBoolean(source.bounce);
    builder.writeTuple(storeTupleStateInit(source.init));
    return builder.build();
}

export function dictValueParserDeployParameters(): DictionaryValue<DeployParameters> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDeployParameters(src)).endCell());
        },
        parse: (src) => {
            return loadDeployParameters(src.loadRef().beginParse());
        }
    }
}

export type StdAddress = {
    $$type: 'StdAddress';
    workchain: bigint;
    address: bigint;
}

export function storeStdAddress(src: StdAddress) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeInt(src.workchain, 8);
        b_0.storeUint(src.address, 256);
    };
}

export function loadStdAddress(slice: Slice) {
    const sc_0 = slice;
    const _workchain = sc_0.loadIntBig(8);
    const _address = sc_0.loadUintBig(256);
    return { $$type: 'StdAddress' as const, workchain: _workchain, address: _address };
}

export function loadTupleStdAddress(source: TupleReader) {
    const _workchain = source.readBigNumber();
    const _address = source.readBigNumber();
    return { $$type: 'StdAddress' as const, workchain: _workchain, address: _address };
}

export function loadGetterTupleStdAddress(source: TupleReader) {
    const _workchain = source.readBigNumber();
    const _address = source.readBigNumber();
    return { $$type: 'StdAddress' as const, workchain: _workchain, address: _address };
}

export function storeTupleStdAddress(source: StdAddress) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.workchain);
    builder.writeNumber(source.address);
    return builder.build();
}

export function dictValueParserStdAddress(): DictionaryValue<StdAddress> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeStdAddress(src)).endCell());
        },
        parse: (src) => {
            return loadStdAddress(src.loadRef().beginParse());
        }
    }
}

export type VarAddress = {
    $$type: 'VarAddress';
    workchain: bigint;
    address: Slice;
}

export function storeVarAddress(src: VarAddress) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeInt(src.workchain, 32);
        b_0.storeRef(src.address.asCell());
    };
}

export function loadVarAddress(slice: Slice) {
    const sc_0 = slice;
    const _workchain = sc_0.loadIntBig(32);
    const _address = sc_0.loadRef().asSlice();
    return { $$type: 'VarAddress' as const, workchain: _workchain, address: _address };
}

export function loadTupleVarAddress(source: TupleReader) {
    const _workchain = source.readBigNumber();
    const _address = source.readCell().asSlice();
    return { $$type: 'VarAddress' as const, workchain: _workchain, address: _address };
}

export function loadGetterTupleVarAddress(source: TupleReader) {
    const _workchain = source.readBigNumber();
    const _address = source.readCell().asSlice();
    return { $$type: 'VarAddress' as const, workchain: _workchain, address: _address };
}

export function storeTupleVarAddress(source: VarAddress) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.workchain);
    builder.writeSlice(source.address.asCell());
    return builder.build();
}

export function dictValueParserVarAddress(): DictionaryValue<VarAddress> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeVarAddress(src)).endCell());
        },
        parse: (src) => {
            return loadVarAddress(src.loadRef().beginParse());
        }
    }
}

export type BasechainAddress = {
    $$type: 'BasechainAddress';
    hash: bigint | null;
}

export function storeBasechainAddress(src: BasechainAddress) {
    return (builder: Builder) => {
        const b_0 = builder;
        if (src.hash !== null && src.hash !== undefined) { b_0.storeBit(true).storeInt(src.hash, 257); } else { b_0.storeBit(false); }
    };
}

export function loadBasechainAddress(slice: Slice) {
    const sc_0 = slice;
    const _hash = sc_0.loadBit() ? sc_0.loadIntBig(257) : null;
    return { $$type: 'BasechainAddress' as const, hash: _hash };
}

export function loadTupleBasechainAddress(source: TupleReader) {
    const _hash = source.readBigNumberOpt();
    return { $$type: 'BasechainAddress' as const, hash: _hash };
}

export function loadGetterTupleBasechainAddress(source: TupleReader) {
    const _hash = source.readBigNumberOpt();
    return { $$type: 'BasechainAddress' as const, hash: _hash };
}

export function storeTupleBasechainAddress(source: BasechainAddress) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.hash);
    return builder.build();
}

export function dictValueParserBasechainAddress(): DictionaryValue<BasechainAddress> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeBasechainAddress(src)).endCell());
        },
        parse: (src) => {
            return loadBasechainAddress(src.loadRef().beginParse());
        }
    }
}

export type NftTransfer = {
    $$type: 'NftTransfer';
    queryId: bigint;
    newOwner: Address;
    responseDestination: Address;
    customPayload: Cell | null;
    forwardAmount: bigint;
    forwardPayload: Slice;
}

export function storeNftTransfer(src: NftTransfer) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(1607220500, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeAddress(src.newOwner);
        b_0.storeAddress(src.responseDestination);
        if (src.customPayload !== null && src.customPayload !== undefined) { b_0.storeBit(true).storeRef(src.customPayload); } else { b_0.storeBit(false); }
        b_0.storeCoins(src.forwardAmount);
        b_0.storeBuilder(src.forwardPayload.asBuilder());
    };
}

export function loadNftTransfer(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 1607220500) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _newOwner = sc_0.loadAddress();
    const _responseDestination = sc_0.loadAddress();
    const _customPayload = sc_0.loadBit() ? sc_0.loadRef() : null;
    const _forwardAmount = sc_0.loadCoins();
    const _forwardPayload = sc_0;
    return { $$type: 'NftTransfer' as const, queryId: _queryId, newOwner: _newOwner, responseDestination: _responseDestination, customPayload: _customPayload, forwardAmount: _forwardAmount, forwardPayload: _forwardPayload };
}

export function loadTupleNftTransfer(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _newOwner = source.readAddress();
    const _responseDestination = source.readAddress();
    const _customPayload = source.readCellOpt();
    const _forwardAmount = source.readBigNumber();
    const _forwardPayload = source.readCell().asSlice();
    return { $$type: 'NftTransfer' as const, queryId: _queryId, newOwner: _newOwner, responseDestination: _responseDestination, customPayload: _customPayload, forwardAmount: _forwardAmount, forwardPayload: _forwardPayload };
}

export function loadGetterTupleNftTransfer(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _newOwner = source.readAddress();
    const _responseDestination = source.readAddress();
    const _customPayload = source.readCellOpt();
    const _forwardAmount = source.readBigNumber();
    const _forwardPayload = source.readCell().asSlice();
    return { $$type: 'NftTransfer' as const, queryId: _queryId, newOwner: _newOwner, responseDestination: _responseDestination, customPayload: _customPayload, forwardAmount: _forwardAmount, forwardPayload: _forwardPayload };
}

export function storeTupleNftTransfer(source: NftTransfer) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeAddress(source.newOwner);
    builder.writeAddress(source.responseDestination);
    builder.writeCell(source.customPayload);
    builder.writeNumber(source.forwardAmount);
    builder.writeSlice(source.forwardPayload.asCell());
    return builder.build();
}

export function dictValueParserNftTransfer(): DictionaryValue<NftTransfer> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeNftTransfer(src)).endCell());
        },
        parse: (src) => {
            return loadNftTransfer(src.loadRef().beginParse());
        }
    }
}

export type Excesses = {
    $$type: 'Excesses';
    queryId: bigint;
}

export function storeExcesses(src: Excesses) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(3576854235, 32);
        b_0.storeUint(src.queryId, 64);
    };
}

export function loadExcesses(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 3576854235) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    return { $$type: 'Excesses' as const, queryId: _queryId };
}

export function loadTupleExcesses(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'Excesses' as const, queryId: _queryId };
}

export function loadGetterTupleExcesses(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'Excesses' as const, queryId: _queryId };
}

export function storeTupleExcesses(source: Excesses) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    return builder.build();
}

export function dictValueParserExcesses(): DictionaryValue<Excesses> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeExcesses(src)).endCell());
        },
        parse: (src) => {
            return loadExcesses(src.loadRef().beginParse());
        }
    }
}

export type OwnershipAssigned = {
    $$type: 'OwnershipAssigned';
    queryId: bigint;
    prevOwner: Address;
    forwardPayload: Slice;
}

export function storeOwnershipAssigned(src: OwnershipAssigned) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(85167505, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeAddress(src.prevOwner);
        b_0.storeBuilder(src.forwardPayload.asBuilder());
    };
}

export function loadOwnershipAssigned(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 85167505) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _prevOwner = sc_0.loadAddress();
    const _forwardPayload = sc_0;
    return { $$type: 'OwnershipAssigned' as const, queryId: _queryId, prevOwner: _prevOwner, forwardPayload: _forwardPayload };
}

export function loadTupleOwnershipAssigned(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _prevOwner = source.readAddress();
    const _forwardPayload = source.readCell().asSlice();
    return { $$type: 'OwnershipAssigned' as const, queryId: _queryId, prevOwner: _prevOwner, forwardPayload: _forwardPayload };
}

export function loadGetterTupleOwnershipAssigned(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _prevOwner = source.readAddress();
    const _forwardPayload = source.readCell().asSlice();
    return { $$type: 'OwnershipAssigned' as const, queryId: _queryId, prevOwner: _prevOwner, forwardPayload: _forwardPayload };
}

export function storeTupleOwnershipAssigned(source: OwnershipAssigned) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeAddress(source.prevOwner);
    builder.writeSlice(source.forwardPayload.asCell());
    return builder.build();
}

export function dictValueParserOwnershipAssigned(): DictionaryValue<OwnershipAssigned> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeOwnershipAssigned(src)).endCell());
        },
        parse: (src) => {
            return loadOwnershipAssigned(src.loadRef().beginParse());
        }
    }
}

export type DeployChild = {
    $$type: 'DeployChild';
    queryId: bigint;
}

export function storeDeployChild(src: DeployChild) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050883585, 32);
        b_0.storeUint(src.queryId, 64);
    };
}

export function loadDeployChild(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050883585) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    return { $$type: 'DeployChild' as const, queryId: _queryId };
}

export function loadTupleDeployChild(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'DeployChild' as const, queryId: _queryId };
}

export function loadGetterTupleDeployChild(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'DeployChild' as const, queryId: _queryId };
}

export function storeTupleDeployChild(source: DeployChild) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    return builder.build();
}

export function dictValueParserDeployChild(): DictionaryValue<DeployChild> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDeployChild(src)).endCell());
        },
        parse: (src) => {
            return loadDeployChild(src.loadRef().beginParse());
        }
    }
}

export type RetryDelivery = {
    $$type: 'RetryDelivery';
    queryId: bigint;
}

export function storeRetryDelivery(src: RetryDelivery) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050883586, 32);
        b_0.storeUint(src.queryId, 64);
    };
}

export function loadRetryDelivery(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050883586) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    return { $$type: 'RetryDelivery' as const, queryId: _queryId };
}

export function loadTupleRetryDelivery(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'RetryDelivery' as const, queryId: _queryId };
}

export function loadGetterTupleRetryDelivery(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'RetryDelivery' as const, queryId: _queryId };
}

export function storeTupleRetryDelivery(source: RetryDelivery) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    return builder.build();
}

export function dictValueParserRetryDelivery(): DictionaryValue<RetryDelivery> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeRetryDelivery(src)).endCell());
        },
        parse: (src) => {
            return loadRetryDelivery(src.loadRef().beginParse());
        }
    }
}

export type RescueStray = {
    $$type: 'RescueStray';
    queryId: bigint;
    nft: Address;
    to: Address;
}

export function storeRescueStray(src: RescueStray) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050883587, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.to);
    };
}

export function loadRescueStray(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050883587) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _nft = sc_0.loadAddress();
    const _to = sc_0.loadAddress();
    return { $$type: 'RescueStray' as const, queryId: _queryId, nft: _nft, to: _to };
}

export function loadTupleRescueStray(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _to = source.readAddress();
    return { $$type: 'RescueStray' as const, queryId: _queryId, nft: _nft, to: _to };
}

export function loadGetterTupleRescueStray(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _to = source.readAddress();
    return { $$type: 'RescueStray' as const, queryId: _queryId, nft: _nft, to: _to };
}

export function storeTupleRescueStray(source: RescueStray) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.to);
    return builder.build();
}

export function dictValueParserRescueStray(): DictionaryValue<RescueStray> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeRescueStray(src)).endCell());
        },
        parse: (src) => {
            return loadRescueStray(src.loadRef().beginParse());
        }
    }
}

export type SaleConfig = {
    $$type: 'SaleConfig';
    seller: Address;
    nft: Address;
    collection: Address;
    price: bigint;
    feeBps: bigint;
    royaltyBps: bigint;
    royaltyAddr: Address;
    feeWallet: Address;
    maxPrice: bigint;
}

export function storeSaleConfig(src: SaleConfig) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.seller);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.collection);
        b_0.storeCoins(src.price);
        b_0.storeUint(src.feeBps, 16);
        b_0.storeUint(src.royaltyBps, 16);
        const b_1 = new Builder();
        b_1.storeAddress(src.royaltyAddr);
        b_1.storeAddress(src.feeWallet);
        b_1.storeCoins(src.maxPrice);
        b_0.storeRef(b_1.endCell());
    };
}

export function loadSaleConfig(slice: Slice) {
    const sc_0 = slice;
    const _seller = sc_0.loadAddress();
    const _nft = sc_0.loadAddress();
    const _collection = sc_0.loadAddress();
    const _price = sc_0.loadCoins();
    const _feeBps = sc_0.loadUintBig(16);
    const _royaltyBps = sc_0.loadUintBig(16);
    const sc_1 = sc_0.loadRef().beginParse();
    const _royaltyAddr = sc_1.loadAddress();
    const _feeWallet = sc_1.loadAddress();
    const _maxPrice = sc_1.loadCoins();
    return { $$type: 'SaleConfig' as const, seller: _seller, nft: _nft, collection: _collection, price: _price, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, maxPrice: _maxPrice };
}

export function loadTupleSaleConfig(source: TupleReader) {
    const _seller = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    const _feeWallet = source.readAddress();
    const _maxPrice = source.readBigNumber();
    return { $$type: 'SaleConfig' as const, seller: _seller, nft: _nft, collection: _collection, price: _price, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, maxPrice: _maxPrice };
}

export function loadGetterTupleSaleConfig(source: TupleReader) {
    const _seller = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    const _feeWallet = source.readAddress();
    const _maxPrice = source.readBigNumber();
    return { $$type: 'SaleConfig' as const, seller: _seller, nft: _nft, collection: _collection, price: _price, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, maxPrice: _maxPrice };
}

export function storeTupleSaleConfig(source: SaleConfig) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.seller);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.collection);
    builder.writeNumber(source.price);
    builder.writeNumber(source.feeBps);
    builder.writeNumber(source.royaltyBps);
    builder.writeAddress(source.royaltyAddr);
    builder.writeAddress(source.feeWallet);
    builder.writeNumber(source.maxPrice);
    return builder.build();
}

export function dictValueParserSaleConfig(): DictionaryValue<SaleConfig> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSaleConfig(src)).endCell());
        },
        parse: (src) => {
            return loadSaleConfig(src.loadRef().beginParse());
        }
    }
}

export type OfferConfig = {
    $$type: 'OfferConfig';
    buyer: Address;
    nft: Address;
    collection: Address;
    price: bigint;
    feeBps: bigint;
    royaltyBps: bigint;
    royaltyAddr: Address;
    feeWallet: Address;
    expiry: bigint;
}

export function storeOfferConfig(src: OfferConfig) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.buyer);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.collection);
        b_0.storeCoins(src.price);
        b_0.storeUint(src.feeBps, 16);
        b_0.storeUint(src.royaltyBps, 16);
        const b_1 = new Builder();
        b_1.storeAddress(src.royaltyAddr);
        b_1.storeAddress(src.feeWallet);
        b_1.storeUint(src.expiry, 32);
        b_0.storeRef(b_1.endCell());
    };
}

export function loadOfferConfig(slice: Slice) {
    const sc_0 = slice;
    const _buyer = sc_0.loadAddress();
    const _nft = sc_0.loadAddress();
    const _collection = sc_0.loadAddress();
    const _price = sc_0.loadCoins();
    const _feeBps = sc_0.loadUintBig(16);
    const _royaltyBps = sc_0.loadUintBig(16);
    const sc_1 = sc_0.loadRef().beginParse();
    const _royaltyAddr = sc_1.loadAddress();
    const _feeWallet = sc_1.loadAddress();
    const _expiry = sc_1.loadUintBig(32);
    return { $$type: 'OfferConfig' as const, buyer: _buyer, nft: _nft, collection: _collection, price: _price, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, expiry: _expiry };
}

export function loadTupleOfferConfig(source: TupleReader) {
    const _buyer = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    const _feeWallet = source.readAddress();
    const _expiry = source.readBigNumber();
    return { $$type: 'OfferConfig' as const, buyer: _buyer, nft: _nft, collection: _collection, price: _price, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, expiry: _expiry };
}

export function loadGetterTupleOfferConfig(source: TupleReader) {
    const _buyer = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    const _feeWallet = source.readAddress();
    const _expiry = source.readBigNumber();
    return { $$type: 'OfferConfig' as const, buyer: _buyer, nft: _nft, collection: _collection, price: _price, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, expiry: _expiry };
}

export function storeTupleOfferConfig(source: OfferConfig) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.buyer);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.collection);
    builder.writeNumber(source.price);
    builder.writeNumber(source.feeBps);
    builder.writeNumber(source.royaltyBps);
    builder.writeAddress(source.royaltyAddr);
    builder.writeAddress(source.feeWallet);
    builder.writeNumber(source.expiry);
    return builder.build();
}

export function dictValueParserOfferConfig(): DictionaryValue<OfferConfig> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeOfferConfig(src)).endCell());
        },
        parse: (src) => {
            return loadOfferConfig(src.loadRef().beginParse());
        }
    }
}

export type DealConfig = {
    $$type: 'DealConfig';
    seller: Address;
    buyer: Address;
    nft: Address;
    collection: Address;
    price: bigint;
    fee: bigint;
    royaltyBps: bigint;
    royaltyAddr: Address;
    feeWallet: Address;
    expiry: bigint;
}

export function storeDealConfig(src: DealConfig) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.seller);
        b_0.storeAddress(src.buyer);
        b_0.storeAddress(src.nft);
        const b_1 = new Builder();
        b_1.storeAddress(src.collection);
        b_1.storeCoins(src.price);
        b_1.storeCoins(src.fee);
        b_1.storeUint(src.royaltyBps, 16);
        b_1.storeAddress(src.royaltyAddr);
        const b_2 = new Builder();
        b_2.storeAddress(src.feeWallet);
        b_2.storeUint(src.expiry, 32);
        b_1.storeRef(b_2.endCell());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadDealConfig(slice: Slice) {
    const sc_0 = slice;
    const _seller = sc_0.loadAddress();
    const _buyer = sc_0.loadAddress();
    const _nft = sc_0.loadAddress();
    const sc_1 = sc_0.loadRef().beginParse();
    const _collection = sc_1.loadAddress();
    const _price = sc_1.loadCoins();
    const _fee = sc_1.loadCoins();
    const _royaltyBps = sc_1.loadUintBig(16);
    const _royaltyAddr = sc_1.loadAddress();
    const sc_2 = sc_1.loadRef().beginParse();
    const _feeWallet = sc_2.loadAddress();
    const _expiry = sc_2.loadUintBig(32);
    return { $$type: 'DealConfig' as const, seller: _seller, buyer: _buyer, nft: _nft, collection: _collection, price: _price, fee: _fee, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, expiry: _expiry };
}

export function loadTupleDealConfig(source: TupleReader) {
    const _seller = source.readAddress();
    const _buyer = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _fee = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    const _feeWallet = source.readAddress();
    const _expiry = source.readBigNumber();
    return { $$type: 'DealConfig' as const, seller: _seller, buyer: _buyer, nft: _nft, collection: _collection, price: _price, fee: _fee, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, expiry: _expiry };
}

export function loadGetterTupleDealConfig(source: TupleReader) {
    const _seller = source.readAddress();
    const _buyer = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _fee = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    const _feeWallet = source.readAddress();
    const _expiry = source.readBigNumber();
    return { $$type: 'DealConfig' as const, seller: _seller, buyer: _buyer, nft: _nft, collection: _collection, price: _price, fee: _fee, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr, feeWallet: _feeWallet, expiry: _expiry };
}

export function storeTupleDealConfig(source: DealConfig) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.seller);
    builder.writeAddress(source.buyer);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.collection);
    builder.writeNumber(source.price);
    builder.writeNumber(source.fee);
    builder.writeNumber(source.royaltyBps);
    builder.writeAddress(source.royaltyAddr);
    builder.writeAddress(source.feeWallet);
    builder.writeNumber(source.expiry);
    return builder.build();
}

export function dictValueParserDealConfig(): DictionaryValue<DealConfig> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDealConfig(src)).endCell());
        },
        parse: (src) => {
            return loadDealConfig(src.loadRef().beginParse());
        }
    }
}

export type Buy = {
    $$type: 'Buy';
    queryId: bigint;
    expectedPrice: bigint;
}

export function storeBuy(src: Buy) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050883841, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeCoins(src.expectedPrice);
    };
}

export function loadBuy(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050883841) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _expectedPrice = sc_0.loadCoins();
    return { $$type: 'Buy' as const, queryId: _queryId, expectedPrice: _expectedPrice };
}

export function loadTupleBuy(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _expectedPrice = source.readBigNumber();
    return { $$type: 'Buy' as const, queryId: _queryId, expectedPrice: _expectedPrice };
}

export function loadGetterTupleBuy(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _expectedPrice = source.readBigNumber();
    return { $$type: 'Buy' as const, queryId: _queryId, expectedPrice: _expectedPrice };
}

export function storeTupleBuy(source: Buy) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeNumber(source.expectedPrice);
    return builder.build();
}

export function dictValueParserBuy(): DictionaryValue<Buy> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeBuy(src)).endCell());
        },
        parse: (src) => {
            return loadBuy(src.loadRef().beginParse());
        }
    }
}

export type CancelSale = {
    $$type: 'CancelSale';
    queryId: bigint;
}

export function storeCancelSale(src: CancelSale) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050883842, 32);
        b_0.storeUint(src.queryId, 64);
    };
}

export function loadCancelSale(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050883842) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    return { $$type: 'CancelSale' as const, queryId: _queryId };
}

export function loadTupleCancelSale(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'CancelSale' as const, queryId: _queryId };
}

export function loadGetterTupleCancelSale(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'CancelSale' as const, queryId: _queryId };
}

export function storeTupleCancelSale(source: CancelSale) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    return builder.build();
}

export function dictValueParserCancelSale(): DictionaryValue<CancelSale> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeCancelSale(src)).endCell());
        },
        parse: (src) => {
            return loadCancelSale(src.loadRef().beginParse());
        }
    }
}

export type ChangePrice = {
    $$type: 'ChangePrice';
    queryId: bigint;
    newPrice: bigint;
}

export function storeChangePrice(src: ChangePrice) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050883843, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeCoins(src.newPrice);
    };
}

export function loadChangePrice(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050883843) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _newPrice = sc_0.loadCoins();
    return { $$type: 'ChangePrice' as const, queryId: _queryId, newPrice: _newPrice };
}

export function loadTupleChangePrice(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _newPrice = source.readBigNumber();
    return { $$type: 'ChangePrice' as const, queryId: _queryId, newPrice: _newPrice };
}

export function loadGetterTupleChangePrice(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _newPrice = source.readBigNumber();
    return { $$type: 'ChangePrice' as const, queryId: _queryId, newPrice: _newPrice };
}

export function storeTupleChangePrice(source: ChangePrice) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeNumber(source.newPrice);
    return builder.build();
}

export function dictValueParserChangePrice(): DictionaryValue<ChangePrice> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeChangePrice(src)).endCell());
        },
        parse: (src) => {
            return loadChangePrice(src.loadRef().beginParse());
        }
    }
}

export type SaleState = {
    $$type: 'SaleState';
    registry: Address;
    id: bigint;
    cfg: SaleConfig;
    deployed: boolean;
    active: boolean;
    closed: boolean;
    nftTo: Address | null;
    price: bigint;
}

export function storeSaleState(src: SaleState) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.registry);
        b_0.storeUint(src.id, 64);
        const b_1 = new Builder();
        b_1.store(storeSaleConfig(src.cfg));
        b_1.storeBit(src.deployed);
        b_1.storeBit(src.active);
        b_1.storeBit(src.closed);
        const b_2 = new Builder();
        b_2.storeAddress(src.nftTo);
        b_2.storeCoins(src.price);
        b_1.storeRef(b_2.endCell());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadSaleState(slice: Slice) {
    const sc_0 = slice;
    const _registry = sc_0.loadAddress();
    const _id = sc_0.loadUintBig(64);
    const sc_1 = sc_0.loadRef().beginParse();
    const _cfg = loadSaleConfig(sc_1);
    const _deployed = sc_1.loadBit();
    const _active = sc_1.loadBit();
    const _closed = sc_1.loadBit();
    const sc_2 = sc_1.loadRef().beginParse();
    const _nftTo = sc_2.loadMaybeAddress();
    const _price = sc_2.loadCoins();
    return { $$type: 'SaleState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, active: _active, closed: _closed, nftTo: _nftTo, price: _price };
}

export function loadTupleSaleState(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadTupleSaleConfig(source);
    const _deployed = source.readBoolean();
    const _active = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _price = source.readBigNumber();
    return { $$type: 'SaleState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, active: _active, closed: _closed, nftTo: _nftTo, price: _price };
}

export function loadGetterTupleSaleState(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadGetterTupleSaleConfig(source);
    const _deployed = source.readBoolean();
    const _active = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _price = source.readBigNumber();
    return { $$type: 'SaleState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, active: _active, closed: _closed, nftTo: _nftTo, price: _price };
}

export function storeTupleSaleState(source: SaleState) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.registry);
    builder.writeNumber(source.id);
    builder.writeTuple(storeTupleSaleConfig(source.cfg));
    builder.writeBoolean(source.deployed);
    builder.writeBoolean(source.active);
    builder.writeBoolean(source.closed);
    builder.writeAddress(source.nftTo);
    builder.writeNumber(source.price);
    return builder.build();
}

export function dictValueParserSaleState(): DictionaryValue<SaleState> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSaleState(src)).endCell());
        },
        parse: (src) => {
            return loadSaleState(src.loadRef().beginParse());
        }
    }
}

export type Sale$Data = {
    $$type: 'Sale$Data';
    registry: Address;
    id: bigint;
    cfg: SaleConfig;
    deployed: boolean;
    active: boolean;
    closed: boolean;
    nftTo: Address | null;
    strayFrom: Address | null;
    nftRescued: boolean;
    returningTo: Address | null;
    returnSeq: bigint;
    owedTo: Address | null;
    price: bigint;
}

export function storeSale$Data(src: Sale$Data) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.registry);
        b_0.storeUint(src.id, 64);
        const b_1 = new Builder();
        b_1.store(storeSaleConfig(src.cfg));
        b_1.storeBit(src.deployed);
        b_1.storeBit(src.active);
        b_1.storeBit(src.closed);
        const b_2 = new Builder();
        b_2.storeAddress(src.nftTo);
        b_2.storeAddress(src.strayFrom);
        b_2.storeBit(src.nftRescued);
        b_2.storeAddress(src.returningTo);
        b_2.storeUint(src.returnSeq, 32);
        const b_3 = new Builder();
        b_3.storeAddress(src.owedTo);
        b_3.storeCoins(src.price);
        b_2.storeRef(b_3.endCell());
        b_1.storeRef(b_2.endCell());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadSale$Data(slice: Slice) {
    const sc_0 = slice;
    const _registry = sc_0.loadAddress();
    const _id = sc_0.loadUintBig(64);
    const sc_1 = sc_0.loadRef().beginParse();
    const _cfg = loadSaleConfig(sc_1);
    const _deployed = sc_1.loadBit();
    const _active = sc_1.loadBit();
    const _closed = sc_1.loadBit();
    const sc_2 = sc_1.loadRef().beginParse();
    const _nftTo = sc_2.loadMaybeAddress();
    const _strayFrom = sc_2.loadMaybeAddress();
    const _nftRescued = sc_2.loadBit();
    const _returningTo = sc_2.loadMaybeAddress();
    const _returnSeq = sc_2.loadUintBig(32);
    const sc_3 = sc_2.loadRef().beginParse();
    const _owedTo = sc_3.loadMaybeAddress();
    const _price = sc_3.loadCoins();
    return { $$type: 'Sale$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, active: _active, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo, price: _price };
}

export function loadTupleSale$Data(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadTupleSaleConfig(source);
    const _deployed = source.readBoolean();
    const _active = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _strayFrom = source.readAddressOpt();
    const _nftRescued = source.readBoolean();
    const _returningTo = source.readAddressOpt();
    const _returnSeq = source.readBigNumber();
    const _owedTo = source.readAddressOpt();
    const _price = source.readBigNumber();
    return { $$type: 'Sale$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, active: _active, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo, price: _price };
}

export function loadGetterTupleSale$Data(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadGetterTupleSaleConfig(source);
    const _deployed = source.readBoolean();
    const _active = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _strayFrom = source.readAddressOpt();
    const _nftRescued = source.readBoolean();
    const _returningTo = source.readAddressOpt();
    const _returnSeq = source.readBigNumber();
    const _owedTo = source.readAddressOpt();
    const _price = source.readBigNumber();
    return { $$type: 'Sale$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, active: _active, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo, price: _price };
}

export function storeTupleSale$Data(source: Sale$Data) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.registry);
    builder.writeNumber(source.id);
    builder.writeTuple(storeTupleSaleConfig(source.cfg));
    builder.writeBoolean(source.deployed);
    builder.writeBoolean(source.active);
    builder.writeBoolean(source.closed);
    builder.writeAddress(source.nftTo);
    builder.writeAddress(source.strayFrom);
    builder.writeBoolean(source.nftRescued);
    builder.writeAddress(source.returningTo);
    builder.writeNumber(source.returnSeq);
    builder.writeAddress(source.owedTo);
    builder.writeNumber(source.price);
    return builder.build();
}

export function dictValueParserSale$Data(): DictionaryValue<Sale$Data> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSale$Data(src)).endCell());
        },
        parse: (src) => {
            return loadSale$Data(src.loadRef().beginParse());
        }
    }
}

export type CloseOffer = {
    $$type: 'CloseOffer';
    queryId: bigint;
}

export function storeCloseOffer(src: CloseOffer) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050884097, 32);
        b_0.storeUint(src.queryId, 64);
    };
}

export function loadCloseOffer(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050884097) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    return { $$type: 'CloseOffer' as const, queryId: _queryId };
}

export function loadTupleCloseOffer(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'CloseOffer' as const, queryId: _queryId };
}

export function loadGetterTupleCloseOffer(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'CloseOffer' as const, queryId: _queryId };
}

export function storeTupleCloseOffer(source: CloseOffer) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    return builder.build();
}

export function dictValueParserCloseOffer(): DictionaryValue<CloseOffer> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeCloseOffer(src)).endCell());
        },
        parse: (src) => {
            return loadCloseOffer(src.loadRef().beginParse());
        }
    }
}

export type OfferState = {
    $$type: 'OfferState';
    registry: Address;
    id: bigint;
    cfg: OfferConfig;
    deployed: boolean;
    closed: boolean;
    nftTo: Address | null;
}

export function storeOfferState(src: OfferState) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.registry);
        b_0.storeUint(src.id, 64);
        const b_1 = new Builder();
        b_1.store(storeOfferConfig(src.cfg));
        b_1.storeBit(src.deployed);
        b_1.storeBit(src.closed);
        const b_2 = new Builder();
        b_2.storeAddress(src.nftTo);
        b_1.storeRef(b_2.endCell());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadOfferState(slice: Slice) {
    const sc_0 = slice;
    const _registry = sc_0.loadAddress();
    const _id = sc_0.loadUintBig(64);
    const sc_1 = sc_0.loadRef().beginParse();
    const _cfg = loadOfferConfig(sc_1);
    const _deployed = sc_1.loadBit();
    const _closed = sc_1.loadBit();
    const sc_2 = sc_1.loadRef().beginParse();
    const _nftTo = sc_2.loadMaybeAddress();
    return { $$type: 'OfferState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, closed: _closed, nftTo: _nftTo };
}

export function loadTupleOfferState(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadTupleOfferConfig(source);
    const _deployed = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    return { $$type: 'OfferState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, closed: _closed, nftTo: _nftTo };
}

export function loadGetterTupleOfferState(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadGetterTupleOfferConfig(source);
    const _deployed = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    return { $$type: 'OfferState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, closed: _closed, nftTo: _nftTo };
}

export function storeTupleOfferState(source: OfferState) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.registry);
    builder.writeNumber(source.id);
    builder.writeTuple(storeTupleOfferConfig(source.cfg));
    builder.writeBoolean(source.deployed);
    builder.writeBoolean(source.closed);
    builder.writeAddress(source.nftTo);
    return builder.build();
}

export function dictValueParserOfferState(): DictionaryValue<OfferState> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeOfferState(src)).endCell());
        },
        parse: (src) => {
            return loadOfferState(src.loadRef().beginParse());
        }
    }
}

export type Offer$Data = {
    $$type: 'Offer$Data';
    registry: Address;
    id: bigint;
    cfg: OfferConfig;
    deployed: boolean;
    closed: boolean;
    nftTo: Address | null;
    strayFrom: Address | null;
    nftRescued: boolean;
    returningTo: Address | null;
    returnSeq: bigint;
    owedTo: Address | null;
}

export function storeOffer$Data(src: Offer$Data) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.registry);
        b_0.storeUint(src.id, 64);
        const b_1 = new Builder();
        b_1.store(storeOfferConfig(src.cfg));
        b_1.storeBit(src.deployed);
        b_1.storeBit(src.closed);
        const b_2 = new Builder();
        b_2.storeAddress(src.nftTo);
        b_2.storeAddress(src.strayFrom);
        b_2.storeBit(src.nftRescued);
        b_2.storeAddress(src.returningTo);
        b_2.storeUint(src.returnSeq, 32);
        const b_3 = new Builder();
        b_3.storeAddress(src.owedTo);
        b_2.storeRef(b_3.endCell());
        b_1.storeRef(b_2.endCell());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadOffer$Data(slice: Slice) {
    const sc_0 = slice;
    const _registry = sc_0.loadAddress();
    const _id = sc_0.loadUintBig(64);
    const sc_1 = sc_0.loadRef().beginParse();
    const _cfg = loadOfferConfig(sc_1);
    const _deployed = sc_1.loadBit();
    const _closed = sc_1.loadBit();
    const sc_2 = sc_1.loadRef().beginParse();
    const _nftTo = sc_2.loadMaybeAddress();
    const _strayFrom = sc_2.loadMaybeAddress();
    const _nftRescued = sc_2.loadBit();
    const _returningTo = sc_2.loadMaybeAddress();
    const _returnSeq = sc_2.loadUintBig(32);
    const sc_3 = sc_2.loadRef().beginParse();
    const _owedTo = sc_3.loadMaybeAddress();
    return { $$type: 'Offer$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo };
}

export function loadTupleOffer$Data(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadTupleOfferConfig(source);
    const _deployed = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _strayFrom = source.readAddressOpt();
    const _nftRescued = source.readBoolean();
    const _returningTo = source.readAddressOpt();
    const _returnSeq = source.readBigNumber();
    const _owedTo = source.readAddressOpt();
    return { $$type: 'Offer$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo };
}

export function loadGetterTupleOffer$Data(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadGetterTupleOfferConfig(source);
    const _deployed = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _strayFrom = source.readAddressOpt();
    const _nftRescued = source.readBoolean();
    const _returningTo = source.readAddressOpt();
    const _returnSeq = source.readBigNumber();
    const _owedTo = source.readAddressOpt();
    return { $$type: 'Offer$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo };
}

export function storeTupleOffer$Data(source: Offer$Data) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.registry);
    builder.writeNumber(source.id);
    builder.writeTuple(storeTupleOfferConfig(source.cfg));
    builder.writeBoolean(source.deployed);
    builder.writeBoolean(source.closed);
    builder.writeAddress(source.nftTo);
    builder.writeAddress(source.strayFrom);
    builder.writeBoolean(source.nftRescued);
    builder.writeAddress(source.returningTo);
    builder.writeNumber(source.returnSeq);
    builder.writeAddress(source.owedTo);
    return builder.build();
}

export function dictValueParserOffer$Data(): DictionaryValue<Offer$Data> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeOffer$Data(src)).endCell());
        },
        parse: (src) => {
            return loadOffer$Data(src.loadRef().beginParse());
        }
    }
}

export type DealCommit = {
    $$type: 'DealCommit';
    queryId: bigint;
}

export function storeDealCommit(src: DealCommit) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050884353, 32);
        b_0.storeUint(src.queryId, 64);
    };
}

export function loadDealCommit(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050884353) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    return { $$type: 'DealCommit' as const, queryId: _queryId };
}

export function loadTupleDealCommit(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'DealCommit' as const, queryId: _queryId };
}

export function loadGetterTupleDealCommit(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'DealCommit' as const, queryId: _queryId };
}

export function storeTupleDealCommit(source: DealCommit) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    return builder.build();
}

export function dictValueParserDealCommit(): DictionaryValue<DealCommit> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDealCommit(src)).endCell());
        },
        parse: (src) => {
            return loadDealCommit(src.loadRef().beginParse());
        }
    }
}

export type DealPay = {
    $$type: 'DealPay';
    queryId: bigint;
    expectedPrice: bigint;
}

export function storeDealPay(src: DealPay) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050884354, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeCoins(src.expectedPrice);
    };
}

export function loadDealPay(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050884354) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _expectedPrice = sc_0.loadCoins();
    return { $$type: 'DealPay' as const, queryId: _queryId, expectedPrice: _expectedPrice };
}

export function loadTupleDealPay(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _expectedPrice = source.readBigNumber();
    return { $$type: 'DealPay' as const, queryId: _queryId, expectedPrice: _expectedPrice };
}

export function loadGetterTupleDealPay(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _expectedPrice = source.readBigNumber();
    return { $$type: 'DealPay' as const, queryId: _queryId, expectedPrice: _expectedPrice };
}

export function storeTupleDealPay(source: DealPay) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeNumber(source.expectedPrice);
    return builder.build();
}

export function dictValueParserDealPay(): DictionaryValue<DealPay> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDealPay(src)).endCell());
        },
        parse: (src) => {
            return loadDealPay(src.loadRef().beginParse());
        }
    }
}

export type DealClose = {
    $$type: 'DealClose';
    queryId: bigint;
}

export function storeDealClose(src: DealClose) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050884355, 32);
        b_0.storeUint(src.queryId, 64);
    };
}

export function loadDealClose(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050884355) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    return { $$type: 'DealClose' as const, queryId: _queryId };
}

export function loadTupleDealClose(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'DealClose' as const, queryId: _queryId };
}

export function loadGetterTupleDealClose(source: TupleReader) {
    const _queryId = source.readBigNumber();
    return { $$type: 'DealClose' as const, queryId: _queryId };
}

export function storeTupleDealClose(source: DealClose) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    return builder.build();
}

export function dictValueParserDealClose(): DictionaryValue<DealClose> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDealClose(src)).endCell());
        },
        parse: (src) => {
            return loadDealClose(src.loadRef().beginParse());
        }
    }
}

export type DealState = {
    $$type: 'DealState';
    registry: Address;
    id: bigint;
    cfg: DealConfig;
    deployed: boolean;
    sellerDeposited: boolean;
    buyerCommitted: boolean;
    buyerPaid: boolean;
    closed: boolean;
    nftTo: Address | null;
    buyerExtra: bigint;
}

export function storeDealState(src: DealState) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.registry);
        b_0.storeUint(src.id, 64);
        const b_1 = new Builder();
        b_1.store(storeDealConfig(src.cfg));
        b_1.storeBit(src.deployed);
        b_1.storeBit(src.sellerDeposited);
        b_1.storeBit(src.buyerCommitted);
        b_1.storeBit(src.buyerPaid);
        b_1.storeBit(src.closed);
        const b_2 = new Builder();
        b_2.storeAddress(src.nftTo);
        b_2.storeInt(src.buyerExtra, 257);
        b_1.storeRef(b_2.endCell());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadDealState(slice: Slice) {
    const sc_0 = slice;
    const _registry = sc_0.loadAddress();
    const _id = sc_0.loadUintBig(64);
    const sc_1 = sc_0.loadRef().beginParse();
    const _cfg = loadDealConfig(sc_1);
    const _deployed = sc_1.loadBit();
    const _sellerDeposited = sc_1.loadBit();
    const _buyerCommitted = sc_1.loadBit();
    const _buyerPaid = sc_1.loadBit();
    const _closed = sc_1.loadBit();
    const sc_2 = sc_1.loadRef().beginParse();
    const _nftTo = sc_2.loadMaybeAddress();
    const _buyerExtra = sc_2.loadIntBig(257);
    return { $$type: 'DealState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, sellerDeposited: _sellerDeposited, buyerCommitted: _buyerCommitted, buyerPaid: _buyerPaid, closed: _closed, nftTo: _nftTo, buyerExtra: _buyerExtra };
}

export function loadTupleDealState(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadTupleDealConfig(source);
    const _deployed = source.readBoolean();
    const _sellerDeposited = source.readBoolean();
    const _buyerCommitted = source.readBoolean();
    const _buyerPaid = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _buyerExtra = source.readBigNumber();
    return { $$type: 'DealState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, sellerDeposited: _sellerDeposited, buyerCommitted: _buyerCommitted, buyerPaid: _buyerPaid, closed: _closed, nftTo: _nftTo, buyerExtra: _buyerExtra };
}

export function loadGetterTupleDealState(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadGetterTupleDealConfig(source);
    const _deployed = source.readBoolean();
    const _sellerDeposited = source.readBoolean();
    const _buyerCommitted = source.readBoolean();
    const _buyerPaid = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _buyerExtra = source.readBigNumber();
    return { $$type: 'DealState' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, sellerDeposited: _sellerDeposited, buyerCommitted: _buyerCommitted, buyerPaid: _buyerPaid, closed: _closed, nftTo: _nftTo, buyerExtra: _buyerExtra };
}

export function storeTupleDealState(source: DealState) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.registry);
    builder.writeNumber(source.id);
    builder.writeTuple(storeTupleDealConfig(source.cfg));
    builder.writeBoolean(source.deployed);
    builder.writeBoolean(source.sellerDeposited);
    builder.writeBoolean(source.buyerCommitted);
    builder.writeBoolean(source.buyerPaid);
    builder.writeBoolean(source.closed);
    builder.writeAddress(source.nftTo);
    builder.writeNumber(source.buyerExtra);
    return builder.build();
}

export function dictValueParserDealState(): DictionaryValue<DealState> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDealState(src)).endCell());
        },
        parse: (src) => {
            return loadDealState(src.loadRef().beginParse());
        }
    }
}

export type Deal$Data = {
    $$type: 'Deal$Data';
    registry: Address;
    id: bigint;
    cfg: DealConfig;
    deployed: boolean;
    sellerDeposited: boolean;
    buyerCommitted: boolean;
    buyerPaid: boolean;
    closed: boolean;
    nftTo: Address | null;
    strayFrom: Address | null;
    nftRescued: boolean;
    returningTo: Address | null;
    returnSeq: bigint;
    owedTo: Address | null;
    buyerExtra: bigint;
}

export function storeDeal$Data(src: Deal$Data) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.registry);
        b_0.storeUint(src.id, 64);
        const b_1 = new Builder();
        b_1.store(storeDealConfig(src.cfg));
        b_1.storeBit(src.deployed);
        b_1.storeBit(src.sellerDeposited);
        b_1.storeBit(src.buyerCommitted);
        b_1.storeBit(src.buyerPaid);
        b_1.storeBit(src.closed);
        const b_2 = new Builder();
        b_2.storeAddress(src.nftTo);
        b_2.storeAddress(src.strayFrom);
        b_2.storeBit(src.nftRescued);
        b_2.storeAddress(src.returningTo);
        b_2.storeUint(src.returnSeq, 32);
        const b_3 = new Builder();
        b_3.storeAddress(src.owedTo);
        b_3.storeCoins(src.buyerExtra);
        b_2.storeRef(b_3.endCell());
        b_1.storeRef(b_2.endCell());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadDeal$Data(slice: Slice) {
    const sc_0 = slice;
    const _registry = sc_0.loadAddress();
    const _id = sc_0.loadUintBig(64);
    const sc_1 = sc_0.loadRef().beginParse();
    const _cfg = loadDealConfig(sc_1);
    const _deployed = sc_1.loadBit();
    const _sellerDeposited = sc_1.loadBit();
    const _buyerCommitted = sc_1.loadBit();
    const _buyerPaid = sc_1.loadBit();
    const _closed = sc_1.loadBit();
    const sc_2 = sc_1.loadRef().beginParse();
    const _nftTo = sc_2.loadMaybeAddress();
    const _strayFrom = sc_2.loadMaybeAddress();
    const _nftRescued = sc_2.loadBit();
    const _returningTo = sc_2.loadMaybeAddress();
    const _returnSeq = sc_2.loadUintBig(32);
    const sc_3 = sc_2.loadRef().beginParse();
    const _owedTo = sc_3.loadMaybeAddress();
    const _buyerExtra = sc_3.loadCoins();
    return { $$type: 'Deal$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, sellerDeposited: _sellerDeposited, buyerCommitted: _buyerCommitted, buyerPaid: _buyerPaid, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo, buyerExtra: _buyerExtra };
}

export function loadTupleDeal$Data(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadTupleDealConfig(source);
    const _deployed = source.readBoolean();
    const _sellerDeposited = source.readBoolean();
    const _buyerCommitted = source.readBoolean();
    const _buyerPaid = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _strayFrom = source.readAddressOpt();
    const _nftRescued = source.readBoolean();
    const _returningTo = source.readAddressOpt();
    const _returnSeq = source.readBigNumber();
    const _owedTo = source.readAddressOpt();
    const _buyerExtra = source.readBigNumber();
    return { $$type: 'Deal$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, sellerDeposited: _sellerDeposited, buyerCommitted: _buyerCommitted, buyerPaid: _buyerPaid, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo, buyerExtra: _buyerExtra };
}

export function loadGetterTupleDeal$Data(source: TupleReader) {
    const _registry = source.readAddress();
    const _id = source.readBigNumber();
    const _cfg = loadGetterTupleDealConfig(source);
    const _deployed = source.readBoolean();
    const _sellerDeposited = source.readBoolean();
    const _buyerCommitted = source.readBoolean();
    const _buyerPaid = source.readBoolean();
    const _closed = source.readBoolean();
    const _nftTo = source.readAddressOpt();
    const _strayFrom = source.readAddressOpt();
    const _nftRescued = source.readBoolean();
    const _returningTo = source.readAddressOpt();
    const _returnSeq = source.readBigNumber();
    const _owedTo = source.readAddressOpt();
    const _buyerExtra = source.readBigNumber();
    return { $$type: 'Deal$Data' as const, registry: _registry, id: _id, cfg: _cfg, deployed: _deployed, sellerDeposited: _sellerDeposited, buyerCommitted: _buyerCommitted, buyerPaid: _buyerPaid, closed: _closed, nftTo: _nftTo, strayFrom: _strayFrom, nftRescued: _nftRescued, returningTo: _returningTo, returnSeq: _returnSeq, owedTo: _owedTo, buyerExtra: _buyerExtra };
}

export function storeTupleDeal$Data(source: Deal$Data) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.registry);
    builder.writeNumber(source.id);
    builder.writeTuple(storeTupleDealConfig(source.cfg));
    builder.writeBoolean(source.deployed);
    builder.writeBoolean(source.sellerDeposited);
    builder.writeBoolean(source.buyerCommitted);
    builder.writeBoolean(source.buyerPaid);
    builder.writeBoolean(source.closed);
    builder.writeAddress(source.nftTo);
    builder.writeAddress(source.strayFrom);
    builder.writeBoolean(source.nftRescued);
    builder.writeAddress(source.returningTo);
    builder.writeNumber(source.returnSeq);
    builder.writeAddress(source.owedTo);
    builder.writeNumber(source.buyerExtra);
    return builder.build();
}

export function dictValueParserDeal$Data(): DictionaryValue<Deal$Data> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeDeal$Data(src)).endCell());
        },
        parse: (src) => {
            return loadDeal$Data(src.loadRef().beginParse());
        }
    }
}

export type CollectionCfg = {
    $$type: 'CollectionCfg';
    feeBps: bigint;
    royaltyBps: bigint;
    royaltyAddr: Address;
}

export function storeCollectionCfg(src: CollectionCfg) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(src.feeBps, 16);
        b_0.storeUint(src.royaltyBps, 16);
        b_0.storeAddress(src.royaltyAddr);
    };
}

export function loadCollectionCfg(slice: Slice) {
    const sc_0 = slice;
    const _feeBps = sc_0.loadUintBig(16);
    const _royaltyBps = sc_0.loadUintBig(16);
    const _royaltyAddr = sc_0.loadAddress();
    return { $$type: 'CollectionCfg' as const, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr };
}

export function loadTupleCollectionCfg(source: TupleReader) {
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    return { $$type: 'CollectionCfg' as const, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr };
}

export function loadGetterTupleCollectionCfg(source: TupleReader) {
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    return { $$type: 'CollectionCfg' as const, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr };
}

export function storeTupleCollectionCfg(source: CollectionCfg) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.feeBps);
    builder.writeNumber(source.royaltyBps);
    builder.writeAddress(source.royaltyAddr);
    return builder.build();
}

export function dictValueParserCollectionCfg(): DictionaryValue<CollectionCfg> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeCollectionCfg(src)).endCell());
        },
        parse: (src) => {
            return loadCollectionCfg(src.loadRef().beginParse());
        }
    }
}

export type MarketConfig = {
    $$type: 'MarketConfig';
    owner: Address;
    pendingOwner: Address | null;
    feeWallet: Address;
    defaultFeeBps: bigint;
    otcFeeBps: bigint;
    otcMinFee: bigint;
    maxPrice: bigint;
    paused: boolean;
    nextId: bigint;
}

export function storeMarketConfig(src: MarketConfig) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.owner);
        b_0.storeAddress(src.pendingOwner);
        b_0.storeAddress(src.feeWallet);
        b_0.storeUint(src.defaultFeeBps, 16);
        b_0.storeUint(src.otcFeeBps, 16);
        b_0.storeCoins(src.otcMinFee);
        const b_1 = new Builder();
        b_1.storeCoins(src.maxPrice);
        b_1.storeBit(src.paused);
        b_1.storeUint(src.nextId, 64);
        b_0.storeRef(b_1.endCell());
    };
}

export function loadMarketConfig(slice: Slice) {
    const sc_0 = slice;
    const _owner = sc_0.loadAddress();
    const _pendingOwner = sc_0.loadMaybeAddress();
    const _feeWallet = sc_0.loadAddress();
    const _defaultFeeBps = sc_0.loadUintBig(16);
    const _otcFeeBps = sc_0.loadUintBig(16);
    const _otcMinFee = sc_0.loadCoins();
    const sc_1 = sc_0.loadRef().beginParse();
    const _maxPrice = sc_1.loadCoins();
    const _paused = sc_1.loadBit();
    const _nextId = sc_1.loadUintBig(64);
    return { $$type: 'MarketConfig' as const, owner: _owner, pendingOwner: _pendingOwner, feeWallet: _feeWallet, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee, maxPrice: _maxPrice, paused: _paused, nextId: _nextId };
}

export function loadTupleMarketConfig(source: TupleReader) {
    const _owner = source.readAddress();
    const _pendingOwner = source.readAddressOpt();
    const _feeWallet = source.readAddress();
    const _defaultFeeBps = source.readBigNumber();
    const _otcFeeBps = source.readBigNumber();
    const _otcMinFee = source.readBigNumber();
    const _maxPrice = source.readBigNumber();
    const _paused = source.readBoolean();
    const _nextId = source.readBigNumber();
    return { $$type: 'MarketConfig' as const, owner: _owner, pendingOwner: _pendingOwner, feeWallet: _feeWallet, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee, maxPrice: _maxPrice, paused: _paused, nextId: _nextId };
}

export function loadGetterTupleMarketConfig(source: TupleReader) {
    const _owner = source.readAddress();
    const _pendingOwner = source.readAddressOpt();
    const _feeWallet = source.readAddress();
    const _defaultFeeBps = source.readBigNumber();
    const _otcFeeBps = source.readBigNumber();
    const _otcMinFee = source.readBigNumber();
    const _maxPrice = source.readBigNumber();
    const _paused = source.readBoolean();
    const _nextId = source.readBigNumber();
    return { $$type: 'MarketConfig' as const, owner: _owner, pendingOwner: _pendingOwner, feeWallet: _feeWallet, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee, maxPrice: _maxPrice, paused: _paused, nextId: _nextId };
}

export function storeTupleMarketConfig(source: MarketConfig) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.owner);
    builder.writeAddress(source.pendingOwner);
    builder.writeAddress(source.feeWallet);
    builder.writeNumber(source.defaultFeeBps);
    builder.writeNumber(source.otcFeeBps);
    builder.writeNumber(source.otcMinFee);
    builder.writeNumber(source.maxPrice);
    builder.writeBoolean(source.paused);
    builder.writeNumber(source.nextId);
    return builder.build();
}

export function dictValueParserMarketConfig(): DictionaryValue<MarketConfig> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeMarketConfig(src)).endCell());
        },
        parse: (src) => {
            return loadMarketConfig(src.loadRef().beginParse());
        }
    }
}

export type CreateSale = {
    $$type: 'CreateSale';
    queryId: bigint;
    nft: Address;
    collection: Address;
    price: bigint;
}

export function storeCreateSale(src: CreateSale) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887681, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.collection);
        b_0.storeCoins(src.price);
    };
}

export function loadCreateSale(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887681) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _nft = sc_0.loadAddress();
    const _collection = sc_0.loadAddress();
    const _price = sc_0.loadCoins();
    return { $$type: 'CreateSale' as const, queryId: _queryId, nft: _nft, collection: _collection, price: _price };
}

export function loadTupleCreateSale(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    return { $$type: 'CreateSale' as const, queryId: _queryId, nft: _nft, collection: _collection, price: _price };
}

export function loadGetterTupleCreateSale(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    return { $$type: 'CreateSale' as const, queryId: _queryId, nft: _nft, collection: _collection, price: _price };
}

export function storeTupleCreateSale(source: CreateSale) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.collection);
    builder.writeNumber(source.price);
    return builder.build();
}

export function dictValueParserCreateSale(): DictionaryValue<CreateSale> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeCreateSale(src)).endCell());
        },
        parse: (src) => {
            return loadCreateSale(src.loadRef().beginParse());
        }
    }
}

export type CreateOffer = {
    $$type: 'CreateOffer';
    queryId: bigint;
    nft: Address;
    collection: Address;
    price: bigint;
    durationHours: bigint;
}

export function storeCreateOffer(src: CreateOffer) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887682, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.collection);
        b_0.storeCoins(src.price);
        b_0.storeUint(src.durationHours, 16);
    };
}

export function loadCreateOffer(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887682) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _nft = sc_0.loadAddress();
    const _collection = sc_0.loadAddress();
    const _price = sc_0.loadCoins();
    const _durationHours = sc_0.loadUintBig(16);
    return { $$type: 'CreateOffer' as const, queryId: _queryId, nft: _nft, collection: _collection, price: _price, durationHours: _durationHours };
}

export function loadTupleCreateOffer(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _durationHours = source.readBigNumber();
    return { $$type: 'CreateOffer' as const, queryId: _queryId, nft: _nft, collection: _collection, price: _price, durationHours: _durationHours };
}

export function loadGetterTupleCreateOffer(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _durationHours = source.readBigNumber();
    return { $$type: 'CreateOffer' as const, queryId: _queryId, nft: _nft, collection: _collection, price: _price, durationHours: _durationHours };
}

export function storeTupleCreateOffer(source: CreateOffer) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.collection);
    builder.writeNumber(source.price);
    builder.writeNumber(source.durationHours);
    return builder.build();
}

export function dictValueParserCreateOffer(): DictionaryValue<CreateOffer> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeCreateOffer(src)).endCell());
        },
        parse: (src) => {
            return loadCreateOffer(src.loadRef().beginParse());
        }
    }
}

export type CreateDeal = {
    $$type: 'CreateDeal';
    queryId: bigint;
    buyer: Address;
    nft: Address;
    collection: Address;
    price: bigint;
    durationHours: bigint;
}

export function storeCreateDeal(src: CreateDeal) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887683, 32);
        b_0.storeUint(src.queryId, 64);
        b_0.storeAddress(src.buyer);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.collection);
        b_0.storeCoins(src.price);
        const b_1 = new Builder();
        b_1.storeUint(src.durationHours, 16);
        b_0.storeRef(b_1.endCell());
    };
}

export function loadCreateDeal(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887683) { throw Error('Invalid prefix'); }
    const _queryId = sc_0.loadUintBig(64);
    const _buyer = sc_0.loadAddress();
    const _nft = sc_0.loadAddress();
    const _collection = sc_0.loadAddress();
    const _price = sc_0.loadCoins();
    const sc_1 = sc_0.loadRef().beginParse();
    const _durationHours = sc_1.loadUintBig(16);
    return { $$type: 'CreateDeal' as const, queryId: _queryId, buyer: _buyer, nft: _nft, collection: _collection, price: _price, durationHours: _durationHours };
}

export function loadTupleCreateDeal(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _buyer = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _durationHours = source.readBigNumber();
    return { $$type: 'CreateDeal' as const, queryId: _queryId, buyer: _buyer, nft: _nft, collection: _collection, price: _price, durationHours: _durationHours };
}

export function loadGetterTupleCreateDeal(source: TupleReader) {
    const _queryId = source.readBigNumber();
    const _buyer = source.readAddress();
    const _nft = source.readAddress();
    const _collection = source.readAddress();
    const _price = source.readBigNumber();
    const _durationHours = source.readBigNumber();
    return { $$type: 'CreateDeal' as const, queryId: _queryId, buyer: _buyer, nft: _nft, collection: _collection, price: _price, durationHours: _durationHours };
}

export function storeTupleCreateDeal(source: CreateDeal) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.queryId);
    builder.writeAddress(source.buyer);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.collection);
    builder.writeNumber(source.price);
    builder.writeNumber(source.durationHours);
    return builder.build();
}

export function dictValueParserCreateDeal(): DictionaryValue<CreateDeal> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeCreateDeal(src)).endCell());
        },
        parse: (src) => {
            return loadCreateDeal(src.loadRef().beginParse());
        }
    }
}

export type SetCollection = {
    $$type: 'SetCollection';
    collection: Address;
    feeBps: bigint;
    royaltyBps: bigint;
    royaltyAddr: Address;
}

export function storeSetCollection(src: SetCollection) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887937, 32);
        b_0.storeAddress(src.collection);
        b_0.storeUint(src.feeBps, 16);
        b_0.storeUint(src.royaltyBps, 16);
        b_0.storeAddress(src.royaltyAddr);
    };
}

export function loadSetCollection(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887937) { throw Error('Invalid prefix'); }
    const _collection = sc_0.loadAddress();
    const _feeBps = sc_0.loadUintBig(16);
    const _royaltyBps = sc_0.loadUintBig(16);
    const _royaltyAddr = sc_0.loadAddress();
    return { $$type: 'SetCollection' as const, collection: _collection, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr };
}

export function loadTupleSetCollection(source: TupleReader) {
    const _collection = source.readAddress();
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    return { $$type: 'SetCollection' as const, collection: _collection, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr };
}

export function loadGetterTupleSetCollection(source: TupleReader) {
    const _collection = source.readAddress();
    const _feeBps = source.readBigNumber();
    const _royaltyBps = source.readBigNumber();
    const _royaltyAddr = source.readAddress();
    return { $$type: 'SetCollection' as const, collection: _collection, feeBps: _feeBps, royaltyBps: _royaltyBps, royaltyAddr: _royaltyAddr };
}

export function storeTupleSetCollection(source: SetCollection) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.collection);
    builder.writeNumber(source.feeBps);
    builder.writeNumber(source.royaltyBps);
    builder.writeAddress(source.royaltyAddr);
    return builder.build();
}

export function dictValueParserSetCollection(): DictionaryValue<SetCollection> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSetCollection(src)).endCell());
        },
        parse: (src) => {
            return loadSetCollection(src.loadRef().beginParse());
        }
    }
}

export type RemoveCollection = {
    $$type: 'RemoveCollection';
    collection: Address;
}

export function storeRemoveCollection(src: RemoveCollection) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887938, 32);
        b_0.storeAddress(src.collection);
    };
}

export function loadRemoveCollection(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887938) { throw Error('Invalid prefix'); }
    const _collection = sc_0.loadAddress();
    return { $$type: 'RemoveCollection' as const, collection: _collection };
}

export function loadTupleRemoveCollection(source: TupleReader) {
    const _collection = source.readAddress();
    return { $$type: 'RemoveCollection' as const, collection: _collection };
}

export function loadGetterTupleRemoveCollection(source: TupleReader) {
    const _collection = source.readAddress();
    return { $$type: 'RemoveCollection' as const, collection: _collection };
}

export function storeTupleRemoveCollection(source: RemoveCollection) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.collection);
    return builder.build();
}

export function dictValueParserRemoveCollection(): DictionaryValue<RemoveCollection> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeRemoveCollection(src)).endCell());
        },
        parse: (src) => {
            return loadRemoveCollection(src.loadRef().beginParse());
        }
    }
}

export type SetFees = {
    $$type: 'SetFees';
    defaultFeeBps: bigint;
    otcFeeBps: bigint;
    otcMinFee: bigint;
}

export function storeSetFees(src: SetFees) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887939, 32);
        b_0.storeUint(src.defaultFeeBps, 16);
        b_0.storeUint(src.otcFeeBps, 16);
        b_0.storeCoins(src.otcMinFee);
    };
}

export function loadSetFees(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887939) { throw Error('Invalid prefix'); }
    const _defaultFeeBps = sc_0.loadUintBig(16);
    const _otcFeeBps = sc_0.loadUintBig(16);
    const _otcMinFee = sc_0.loadCoins();
    return { $$type: 'SetFees' as const, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee };
}

export function loadTupleSetFees(source: TupleReader) {
    const _defaultFeeBps = source.readBigNumber();
    const _otcFeeBps = source.readBigNumber();
    const _otcMinFee = source.readBigNumber();
    return { $$type: 'SetFees' as const, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee };
}

export function loadGetterTupleSetFees(source: TupleReader) {
    const _defaultFeeBps = source.readBigNumber();
    const _otcFeeBps = source.readBigNumber();
    const _otcMinFee = source.readBigNumber();
    return { $$type: 'SetFees' as const, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee };
}

export function storeTupleSetFees(source: SetFees) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.defaultFeeBps);
    builder.writeNumber(source.otcFeeBps);
    builder.writeNumber(source.otcMinFee);
    return builder.build();
}

export function dictValueParserSetFees(): DictionaryValue<SetFees> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSetFees(src)).endCell());
        },
        parse: (src) => {
            return loadSetFees(src.loadRef().beginParse());
        }
    }
}

export type SetFeeWallet = {
    $$type: 'SetFeeWallet';
    feeWallet: Address;
}

export function storeSetFeeWallet(src: SetFeeWallet) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887940, 32);
        b_0.storeAddress(src.feeWallet);
    };
}

export function loadSetFeeWallet(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887940) { throw Error('Invalid prefix'); }
    const _feeWallet = sc_0.loadAddress();
    return { $$type: 'SetFeeWallet' as const, feeWallet: _feeWallet };
}

export function loadTupleSetFeeWallet(source: TupleReader) {
    const _feeWallet = source.readAddress();
    return { $$type: 'SetFeeWallet' as const, feeWallet: _feeWallet };
}

export function loadGetterTupleSetFeeWallet(source: TupleReader) {
    const _feeWallet = source.readAddress();
    return { $$type: 'SetFeeWallet' as const, feeWallet: _feeWallet };
}

export function storeTupleSetFeeWallet(source: SetFeeWallet) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.feeWallet);
    return builder.build();
}

export function dictValueParserSetFeeWallet(): DictionaryValue<SetFeeWallet> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSetFeeWallet(src)).endCell());
        },
        parse: (src) => {
            return loadSetFeeWallet(src.loadRef().beginParse());
        }
    }
}

export type SetMaxPrice = {
    $$type: 'SetMaxPrice';
    maxPrice: bigint;
}

export function storeSetMaxPrice(src: SetMaxPrice) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887941, 32);
        b_0.storeCoins(src.maxPrice);
    };
}

export function loadSetMaxPrice(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887941) { throw Error('Invalid prefix'); }
    const _maxPrice = sc_0.loadCoins();
    return { $$type: 'SetMaxPrice' as const, maxPrice: _maxPrice };
}

export function loadTupleSetMaxPrice(source: TupleReader) {
    const _maxPrice = source.readBigNumber();
    return { $$type: 'SetMaxPrice' as const, maxPrice: _maxPrice };
}

export function loadGetterTupleSetMaxPrice(source: TupleReader) {
    const _maxPrice = source.readBigNumber();
    return { $$type: 'SetMaxPrice' as const, maxPrice: _maxPrice };
}

export function storeTupleSetMaxPrice(source: SetMaxPrice) {
    const builder = new TupleBuilder();
    builder.writeNumber(source.maxPrice);
    return builder.build();
}

export function dictValueParserSetMaxPrice(): DictionaryValue<SetMaxPrice> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSetMaxPrice(src)).endCell());
        },
        parse: (src) => {
            return loadSetMaxPrice(src.loadRef().beginParse());
        }
    }
}

export type SetPaused = {
    $$type: 'SetPaused';
    paused: boolean;
}

export function storeSetPaused(src: SetPaused) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887942, 32);
        b_0.storeBit(src.paused);
    };
}

export function loadSetPaused(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887942) { throw Error('Invalid prefix'); }
    const _paused = sc_0.loadBit();
    return { $$type: 'SetPaused' as const, paused: _paused };
}

export function loadTupleSetPaused(source: TupleReader) {
    const _paused = source.readBoolean();
    return { $$type: 'SetPaused' as const, paused: _paused };
}

export function loadGetterTupleSetPaused(source: TupleReader) {
    const _paused = source.readBoolean();
    return { $$type: 'SetPaused' as const, paused: _paused };
}

export function storeTupleSetPaused(source: SetPaused) {
    const builder = new TupleBuilder();
    builder.writeBoolean(source.paused);
    return builder.build();
}

export function dictValueParserSetPaused(): DictionaryValue<SetPaused> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeSetPaused(src)).endCell());
        },
        parse: (src) => {
            return loadSetPaused(src.loadRef().beginParse());
        }
    }
}

export type ProposeOwner = {
    $$type: 'ProposeOwner';
    newOwner: Address;
}

export function storeProposeOwner(src: ProposeOwner) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887943, 32);
        b_0.storeAddress(src.newOwner);
    };
}

export function loadProposeOwner(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887943) { throw Error('Invalid prefix'); }
    const _newOwner = sc_0.loadAddress();
    return { $$type: 'ProposeOwner' as const, newOwner: _newOwner };
}

export function loadTupleProposeOwner(source: TupleReader) {
    const _newOwner = source.readAddress();
    return { $$type: 'ProposeOwner' as const, newOwner: _newOwner };
}

export function loadGetterTupleProposeOwner(source: TupleReader) {
    const _newOwner = source.readAddress();
    return { $$type: 'ProposeOwner' as const, newOwner: _newOwner };
}

export function storeTupleProposeOwner(source: ProposeOwner) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.newOwner);
    return builder.build();
}

export function dictValueParserProposeOwner(): DictionaryValue<ProposeOwner> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeProposeOwner(src)).endCell());
        },
        parse: (src) => {
            return loadProposeOwner(src.loadRef().beginParse());
        }
    }
}

export type AcceptOwner = {
    $$type: 'AcceptOwner';
}

export function storeAcceptOwner(src: AcceptOwner) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887944, 32);
    };
}

export function loadAcceptOwner(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887944) { throw Error('Invalid prefix'); }
    return { $$type: 'AcceptOwner' as const };
}

export function loadTupleAcceptOwner(source: TupleReader) {
    return { $$type: 'AcceptOwner' as const };
}

export function loadGetterTupleAcceptOwner(source: TupleReader) {
    return { $$type: 'AcceptOwner' as const };
}

export function storeTupleAcceptOwner(source: AcceptOwner) {
    const builder = new TupleBuilder();
    return builder.build();
}

export function dictValueParserAcceptOwner(): DictionaryValue<AcceptOwner> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeAcceptOwner(src)).endCell());
        },
        parse: (src) => {
            return loadAcceptOwner(src.loadRef().beginParse());
        }
    }
}

export type RescueStrayVia = {
    $$type: 'RescueStrayVia';
    target: Address;
    queryId: bigint;
    nft: Address;
    to: Address;
}

export function storeRescueStrayVia(src: RescueStrayVia) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887945, 32);
        b_0.storeAddress(src.target);
        b_0.storeUint(src.queryId, 64);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.to);
    };
}

export function loadRescueStrayVia(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887945) { throw Error('Invalid prefix'); }
    const _target = sc_0.loadAddress();
    const _queryId = sc_0.loadUintBig(64);
    const _nft = sc_0.loadAddress();
    const _to = sc_0.loadAddress();
    return { $$type: 'RescueStrayVia' as const, target: _target, queryId: _queryId, nft: _nft, to: _to };
}

export function loadTupleRescueStrayVia(source: TupleReader) {
    const _target = source.readAddress();
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _to = source.readAddress();
    return { $$type: 'RescueStrayVia' as const, target: _target, queryId: _queryId, nft: _nft, to: _to };
}

export function loadGetterTupleRescueStrayVia(source: TupleReader) {
    const _target = source.readAddress();
    const _queryId = source.readBigNumber();
    const _nft = source.readAddress();
    const _to = source.readAddress();
    return { $$type: 'RescueStrayVia' as const, target: _target, queryId: _queryId, nft: _nft, to: _to };
}

export function storeTupleRescueStrayVia(source: RescueStrayVia) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.target);
    builder.writeNumber(source.queryId);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.to);
    return builder.build();
}

export function dictValueParserRescueStrayVia(): DictionaryValue<RescueStrayVia> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeRescueStrayVia(src)).endCell());
        },
        parse: (src) => {
            return loadRescueStrayVia(src.loadRef().beginParse());
        }
    }
}

export type RescueRequested = {
    $$type: 'RescueRequested';
    target: Address;
    nft: Address;
    to: Address;
}

export function storeRescueRequested(src: RescueRequested) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeUint(2050887952, 32);
        b_0.storeAddress(src.target);
        b_0.storeAddress(src.nft);
        b_0.storeAddress(src.to);
    };
}

export function loadRescueRequested(slice: Slice) {
    const sc_0 = slice;
    if (sc_0.loadUint(32) !== 2050887952) { throw Error('Invalid prefix'); }
    const _target = sc_0.loadAddress();
    const _nft = sc_0.loadAddress();
    const _to = sc_0.loadAddress();
    return { $$type: 'RescueRequested' as const, target: _target, nft: _nft, to: _to };
}

export function loadTupleRescueRequested(source: TupleReader) {
    const _target = source.readAddress();
    const _nft = source.readAddress();
    const _to = source.readAddress();
    return { $$type: 'RescueRequested' as const, target: _target, nft: _nft, to: _to };
}

export function loadGetterTupleRescueRequested(source: TupleReader) {
    const _target = source.readAddress();
    const _nft = source.readAddress();
    const _to = source.readAddress();
    return { $$type: 'RescueRequested' as const, target: _target, nft: _nft, to: _to };
}

export function storeTupleRescueRequested(source: RescueRequested) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.target);
    builder.writeAddress(source.nft);
    builder.writeAddress(source.to);
    return builder.build();
}

export function dictValueParserRescueRequested(): DictionaryValue<RescueRequested> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeRescueRequested(src)).endCell());
        },
        parse: (src) => {
            return loadRescueRequested(src.loadRef().beginParse());
        }
    }
}

export type Marketplace$Data = {
    $$type: 'Marketplace$Data';
    owner: Address;
    pendingOwner: Address | null;
    feeWallet: Address;
    defaultFeeBps: bigint;
    otcFeeBps: bigint;
    otcMinFee: bigint;
    maxPrice: bigint;
    paused: boolean;
    nextId: bigint;
    collections: Dictionary<Address, CollectionCfg>;
}

export function storeMarketplace$Data(src: Marketplace$Data) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.owner);
        b_0.storeAddress(src.pendingOwner);
        b_0.storeAddress(src.feeWallet);
        b_0.storeUint(src.defaultFeeBps, 16);
        b_0.storeUint(src.otcFeeBps, 16);
        b_0.storeCoins(src.otcMinFee);
        const b_1 = new Builder();
        b_1.storeCoins(src.maxPrice);
        b_1.storeBit(src.paused);
        b_1.storeUint(src.nextId, 64);
        b_1.storeDict(src.collections, Dictionary.Keys.Address(), dictValueParserCollectionCfg());
        b_0.storeRef(b_1.endCell());
    };
}

export function loadMarketplace$Data(slice: Slice) {
    const sc_0 = slice;
    const _owner = sc_0.loadAddress();
    const _pendingOwner = sc_0.loadMaybeAddress();
    const _feeWallet = sc_0.loadAddress();
    const _defaultFeeBps = sc_0.loadUintBig(16);
    const _otcFeeBps = sc_0.loadUintBig(16);
    const _otcMinFee = sc_0.loadCoins();
    const sc_1 = sc_0.loadRef().beginParse();
    const _maxPrice = sc_1.loadCoins();
    const _paused = sc_1.loadBit();
    const _nextId = sc_1.loadUintBig(64);
    const _collections = Dictionary.load(Dictionary.Keys.Address(), dictValueParserCollectionCfg(), sc_1);
    return { $$type: 'Marketplace$Data' as const, owner: _owner, pendingOwner: _pendingOwner, feeWallet: _feeWallet, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee, maxPrice: _maxPrice, paused: _paused, nextId: _nextId, collections: _collections };
}

export function loadTupleMarketplace$Data(source: TupleReader) {
    const _owner = source.readAddress();
    const _pendingOwner = source.readAddressOpt();
    const _feeWallet = source.readAddress();
    const _defaultFeeBps = source.readBigNumber();
    const _otcFeeBps = source.readBigNumber();
    const _otcMinFee = source.readBigNumber();
    const _maxPrice = source.readBigNumber();
    const _paused = source.readBoolean();
    const _nextId = source.readBigNumber();
    const _collections = Dictionary.loadDirect(Dictionary.Keys.Address(), dictValueParserCollectionCfg(), source.readCellOpt());
    return { $$type: 'Marketplace$Data' as const, owner: _owner, pendingOwner: _pendingOwner, feeWallet: _feeWallet, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee, maxPrice: _maxPrice, paused: _paused, nextId: _nextId, collections: _collections };
}

export function loadGetterTupleMarketplace$Data(source: TupleReader) {
    const _owner = source.readAddress();
    const _pendingOwner = source.readAddressOpt();
    const _feeWallet = source.readAddress();
    const _defaultFeeBps = source.readBigNumber();
    const _otcFeeBps = source.readBigNumber();
    const _otcMinFee = source.readBigNumber();
    const _maxPrice = source.readBigNumber();
    const _paused = source.readBoolean();
    const _nextId = source.readBigNumber();
    const _collections = Dictionary.loadDirect(Dictionary.Keys.Address(), dictValueParserCollectionCfg(), source.readCellOpt());
    return { $$type: 'Marketplace$Data' as const, owner: _owner, pendingOwner: _pendingOwner, feeWallet: _feeWallet, defaultFeeBps: _defaultFeeBps, otcFeeBps: _otcFeeBps, otcMinFee: _otcMinFee, maxPrice: _maxPrice, paused: _paused, nextId: _nextId, collections: _collections };
}

export function storeTupleMarketplace$Data(source: Marketplace$Data) {
    const builder = new TupleBuilder();
    builder.writeAddress(source.owner);
    builder.writeAddress(source.pendingOwner);
    builder.writeAddress(source.feeWallet);
    builder.writeNumber(source.defaultFeeBps);
    builder.writeNumber(source.otcFeeBps);
    builder.writeNumber(source.otcMinFee);
    builder.writeNumber(source.maxPrice);
    builder.writeBoolean(source.paused);
    builder.writeNumber(source.nextId);
    builder.writeCell(source.collections.size > 0 ? beginCell().storeDictDirect(source.collections, Dictionary.Keys.Address(), dictValueParserCollectionCfg()).endCell() : null);
    return builder.build();
}

export function dictValueParserMarketplace$Data(): DictionaryValue<Marketplace$Data> {
    return {
        serialize: (src, builder) => {
            builder.storeRef(beginCell().store(storeMarketplace$Data(src)).endCell());
        },
        parse: (src) => {
            return loadMarketplace$Data(src.loadRef().beginParse());
        }
    }
}

 type Marketplace_init_args = {
    $$type: 'Marketplace_init_args';
    owner: Address;
    feeWallet: Address;
}

function initMarketplace_init_args(src: Marketplace_init_args) {
    return (builder: Builder) => {
        const b_0 = builder;
        b_0.storeAddress(src.owner);
        b_0.storeAddress(src.feeWallet);
    };
}

async function Marketplace_init(owner: Address, feeWallet: Address) {
    const __code = Cell.fromHex('b5ee9c724102e701004081000228ff008e88f4a413f4bcf2c80bed5320e303ed43d9010f0202710207020120030501f3b8f9f6f29ed44d0d200018e2ffa40d72c01916d93fa4001e201fa40d30fd30ffa00d401d0fa00d200d33ff40430104a104910481047104610456c1a8e1ffa40fa405902d1016d81009654120082101dcd65008218746a52880070706de209111309081112080711110706111006105f104e103d4cbadb3c6ca18040166f8285590db3c705920f90022f9005ad76501d76582020134c8cb17cb0fcb0fcbffcbff71f90400c87401cb0212ca07cbffc9d01301f3b97256f29ed44d0d200018e2ffa40d72c01916d93fa4001e201fa40d30fd30ffa00d401d0fa00d200d33ff40430104a104910481047104610456c1a8e1ffa40fa405902d1016d81009654120082101dcd65008218746a52880070706de209111309081112080711110706111006105f104e103d4cbadb3c6ca18060166f8285590db3c705920f90022f9005ad76501d76582020134c8cb17cb0fcb0fcbffcbff71f90400c87401cb0212ca07cbffc9d048020120080a01bfb926ded44d0d200018e2ffa40d72c01916d93fa4001e201fa40d30fd30ffa00d401d0fa00d200d33ff40430104a104910481047104610456c1a8e1ffa40fa405902d1016d81009654120082101dcd65008218746a52880070706de2db3c6ca980900125479875479875479870201480b0d01c3b042fb5134348000638bfe9035cb00645b64fe900078807e9034c3f4c3fe803500743e80348034cffd010c0412841244120411c41184115b06a387fe903e901640b4405b60402595048020840773594020861d1a94a2001c1c1b78954276cf1b28e00c0104db3c7801fbb2441bcabb5134348000638bfe9035cb00645b64fe900078807e9034c3f4c3fe803500743e80348034cffd010c0412841244120411c41184115b06a387fe903e901640b4405b60402595048020840773594020861d1a94a2001c1c1b7882444502420444c201c44481c1844441814444014413c40f9372d54276cf1b28600e0166f82855a0db3c705920f90022f9005ad76501d76582020134c8cb17cb0fcb0fcbffcbff71f90400c87401cb0212ca07cbffc9d07a01f63001d072d721d200d200fa4021103450666f04f86102f862ed44d0d200018e2ffa40d72c01916d93fa4001e201fa40d30fd30ffa00d401d0fa00d200d33ff40430104a104910481047104610456c1a8e1ffa40fa405902d1016d81009654120082101dcd65008218746a52880070706de20b925f0be0702ad7492010045ec21f95310ad31f0bde2182107a3e1001bae3022182107a3e1002bae3022182107a3e1003bae3022182107a3e1101ba114674d804b65b09d33ffa40fa40fa0030f8416f2430328200e84127b3f2f4109d108c107b106a105d104c103b4aef547fcbdb3c2adb3c813bc80f820afaf080be1ff2f4550851dadb3c06111106105e104d031110032a5612f828095610095561757678120290db3c08a4107c106b105a10491038102746144135db3cc87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed5413d6017088c87001ca0055a150abce18810101cf00c80910781067105610451034430a5089ce16ce14ce58fa02cb0fcb0f01c8ce12ce58fa02cdcdc9140262ff008e88f4a413f4bcf2c80bed53208e9c30eda2edfb01d072d721d200d200fa4021103450666f04f86102f862e1ed43d91520020378a0161f020120171802f1b7a8fda89a1a400031d45b678ae2a2226222822262224222622242222222422222220222222201e22201eaa1d1c83f481020203ae01a803a1f481f481f481f401a61fa61fa803a1f481f481f4006020722070206e206c206a20687221362134aa0e17a2aa12e0e0e0dadae0dae0da5dc5b678ae20be1ed8a30217f020148191a02f1ad8ef6a268690000c7516d9e2b8a8889888a088988890889888908888889088888880888888807888807aa874720fd20408080eb806a00e87d207d207d207d006987e987ea00e87d207d207d0018081c881c081b881b081a881a1c884d884d2a8385e8aa84b8383836b6b836b83697716d9e2b882f87b628c021820201201b1c02f0ab4ced44d0d200018ea2db3c57151113111411131112111311121111111211111110111111100f11100f550e8e41fa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40fa003010391038103710361035103439109b109a55070bd155097070706d6d706d706d2ee2db3c57105f0f6c51218503f8ab15ed44d0d200018ea2db3c57151113111411131112111311121111111211111110111111100f11100f550e8e41fa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40fa003010391038103710361035103439109b109a55070bd155097070706d6d706d706d2ee2db3c57105710571057105710211d1e003e5614561456145614561456145614561456145614561456145614561456142f00445710571057105710571057105710571057105710571057105710571057105710554a02f1bad18ed44d0d200018ea2db3c57151113111411131112111311121111111211111110111111100f11100f550e8e41fa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40fa003010391038103710361035103439109b109a55070bd155097070706d6d706d706d2ee2db3c57105f0f6c518218a03f6ed44d0d200018ea2db3c57151113111411131112111311121111111211111110111111100f11100f550e8e41fa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40fa003010391038103710361035103439109b109a55070bd155097070706d6d706d706d2ee21116e3021114d70d1ff2e0822121232601f6fa40d33fd401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40fa003010391038103710361035103409d200d200d200d430d0d72c01916d93fa4001e201d72c01916d93fa4001e201d200d72c01916d93fa4001e201d31fd430d0d72c01916d93fa4001e201fa00301113111511131113111411131111111211112200281110111111100f11100f10ef10de10cd10bc10ab03a411148020d721f8425611c70593226eb39170e28e8321db3c923070e2e3001112111411121111111311111110111211100f11110f0e11100e551dc87f01ca0011151114111311121111111055e0db3cc9ed5490244403e2820186a0f80121206ef2d0801113111411131112111311121111111211111110111111100f11100f10ef10de10cd10bc10ab109a108910781067105610451034111541305615db3c336d278e948bc52657475726e656420676173801111601db3ce30e02111402111311121111111055e0a0bf25018070804270880411190410246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb009304f682107a3e0001ba8edc5b8200ca24f8425614c705f2f4815e3b08b318f2f41111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a10797f091068105710461035440302c87f01ca0011151114111311121111111055e0db3cc9ed54e021821005138d91bae3022182107a3e0101bae3022144272d3004ce31d33ffa4030f8416f243032205614c7059935820186a0f8016d05de205614c705912b9170e2922ab39170e29229b39170e295225615c7059170e2e302205614c70591269170e2e302205614c7059d018209c9c380b9917f922ab3e2923170e2e302205613c70528292a2b018a10455f0532340f11110f0e11100e10df10ce10bd10ac109b108a10791068105710467f06103510246d046d4313c87f01ca0011151114111311121111111055e0db3cc9ed544402e810235f03708042708810246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb001112111411121111111311111110111211100f11110f0e11100e551dc87f01ca0011151114111311121111111055e0db3cc9ed549d4402a830311113111511131112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a107910681057104610354430db3cc87f01ca0011151114111311121111111055e0db3cc9ed54a04404f28f5732332202a4a9381f5133db3c1112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a10791068105710461035443302c87f01ca0011151114111311121111111055e0db3cc9ed54e059db3c1112111411121111111311111110111211100f11110f0e11100e551dc844a22c0130c87f01ca0011151114111311121111111055e0db3cc9ed544404fa313504d33f31fa0030f8416f2430328200d4102a92703adf099207b3923770e218f2f425db3c8200ba3b015615baf2f4813bc85614821005f5e100a017be16f2f47f70255615530edb3c531edb3c5121a122a11114111611141113111511131112111611121111111511111110111611100f11150f0e11160e0d11150de5adad2e04ca0c11160c0b11150b0a11160a091115095e341036103403111603021116020111170111185615db3c8bf4d61726b6574706c6163652066656582c02111901db3c8b7526f79616c747982c02111701db3c8bd53616c652070726f6365656473856110211180133bebe2f03bcdb3c8bf5075726368617365206368616e6765801111301db3c1110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d108c107b106a1059104810374614400503c87f01ca0011151114111311121111111055e0db3cc9ed54bebf44044a82107a3e0102bae3022182107a3e0103bae302218210d53276dbbae3022182107a3e0002ba31373a3c04e85bf8416f245b8200e9db325612c705f2f48200db2628f2f481188626b3f2f48200b5d527b3917f9bf8276f108210055d4a80bee2f2f41112111411121111111311111110111211100f11110f0e11100e551ddb3c3807e3027f288e8c36377056115612497018db3c9a256eb394316d5055de07e2cd32333502787f256eb394316d5055de8d04531a5cdd1a5b99c818d85b98d95b1b195920561301db3c07c87f01ca0011151114111311121111111055e0db3cc9ed54bf4403f21113111511131112111411121111111511111110111411100f11150f0e11140e0d11150d0c11140c0b11150b0a11140a09111509081114080711150706111406051115050411140403111503021114020111150111148200916b1116db3c3233b301111501f2f46d56131115a4a9381f56100111155615db3ccdba3400681112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a1079106810571046103510244300033c89561301db3cc87f01ca0011151114111311121111111055e0db3cc9ed5436bf4400224c697374696e672063616e63656c6c656402fe3157151114d33f31fa0030f8416f2410235f038200e9db215613c705f2f4811886299227b39170e2f2f4812cb722821005f5e100bef2f48200dc182ac000917f93532abbe2f2f4708042708810246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400383900220000000050726963652075706461746564019cc901fb001112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a107910681057104610354430c87f01ca0011151114111311121111111055e0db3cc9ed544403f831d33f30f8425611c7058e8421db3cba923070e293216eb39170e28ecc820186a0f80101206ef2d0806d7080427088104510246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb0001de111211141112111111131111111011121110c9c33b01440f11110f0e11100e551dc87f01ca0011151114111311121111111055e0db3cc9ed54440226e3020182107a3e0003bae3025f0f5f07f2c0823d4004fc5b813bc8f8416f24135f038210042c1d80bef2f41112111311121111111211111110111111100f11100f550e811d2a1115db3c3403b301111501f2f425b393236eb39170e2e302820082ab269456146eb39170e2f2f41113206ef2d0806d211115a4a9381f5611541033db3c111311141113111211131112111111121111cd3ec83f02c003206ef2d0806d544115a4a9381f5611541033db3c1113111411131112111311121111111211111110111111100f11100f10ef10de10cd10bc10ab109a1089107810670506103458c87f01ca0011151114111311121111111055e0db3cc9ed54c84401761110111111100f11100f10ef10de10cd10bc10ab109a10891078106710561045103458c87f01ca0011151114111311121111111055e0db3cc9ed544403c8d33ffa40fa40308200ca24f8425617c705f2f4813bc8f8416f24135f038210042c1d80bef2f4215613c705e30012db3c1112111411121111111311111110111211100f11110f0e11100e551dc87f01ca0011151114111311121111111055e0db3cc9ed5441cf4403fe1113111511131112111411121111111511111110111411100f11150f0e11140e0d11150d0c11140c0b11150b0a11140a09111509081114080711150706111406051115050411140403111503021114020111150111168200916b1118db3c3504b301111801f2f48200c3e227b392246e9170e29356176e9170e2f2f425e303cd424303c63511137f11137f1116db3c8be4c697374696e6720636c6f736564852f0db3c1110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d108c107b106a10595e3446505e21c87f01ca0011151114111311121111111055e0db3cc9ed54db31cfbf44007802111602021115021112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a107910681057104610357f44550301f6011114011115ce01111201cb3fc8090811110807111007106f105e104d103c4ba05089ce16ce14ce58fa02cb0fcb0f01c8ce12ce58fa02cd18ca0016ca0014ca00c85003206e9430cf84809201cee201206e9430cf84809201cee212ca0058206e9430cf84809201cee213cb1fc85004206e9430cf84809201cee24500105004fa0212cdcdcd04fe5b09d33ffa40fa40fa00d30f30f8416f2430328200e84128b3f2f4109e108d107c106b105a104e103d102c11101f561053bfdb3c2ddb3c81461d2dc200952d8102d0bb9170e2f2f4813bc82e821005f5e100a0820afaf080a001111101be01111001f2f4550851eddb3cf8230f810e10a81fa00711120706111106051110057576784702b0104f4130542ea0f828095611095561db3c09a4106c105b104a1039102810671056044135db3cc87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed5448d6017088c87001ca0055a150abce18810101cf00c80910781067105610451034430a5089ce16ce14ce58fa02cb0fcb0f01c8ce12ce12cb1fcdcdc9490228ff008e88f4a413f4bcf2c80bed5320e303ed43d94a56020378a04b540201204c4e02d5b7a8fda89a1a400031d2db678ae262222222422222220222222201e22201eaa1d1c7ff481020203ae01a803a1f481f481f481f401a61fa61fa803a1f481f481a63e6020722070206e206c206a20687221362134aa0e17a2aa12e0e0dadae0dae0dbc5b678ae20be1ed8630574d0002200201484f5002d5ad8ef6a268690000c74b6d9e2b8988888889088888880888888807888807aa87471ffd20408080eb806a00e87d207d207d207d006987e987ea00e87d207d20698f98081c881c081b881b081a881a1c884d884d2a8385e8aa84b83836b6b836b836f16d9e2b882f87b618c0578a020120515202d4ab4ced44d0d200018e96db3c57131111111211111110111111100f11100f550e8e3ffa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40d31f3010391038103710361035103439109b109a55070bd1550970706d6d706d706de2db3c57105f0f6c31578202d0ab15ed44d0d200018e96db3c57131111111211111110111111100f11100f550e8e3ffa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40d31f3010391038103710361035103439109b109a55070bd1550970706d6d706d706de2db3c6cee6c5e575300385612561256125612561256125612561256125612561256125612561202d5bad18ed44d0d200018e96db3c57131111111211111110111111100f11100f550e8e3ffa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40d31f3010391038103710361035103439109b109a55070bd1550970706d6d706d706de2db3c57105f0f6c318575500022203f83001d072d721d200d200fa4021103450666f04f86102f862ed44d0d200018e96db3c57131111111211111110111111100f11100f550e8e3ffa40810101d700d401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40d31f3010391038103710361035103439109b109a55070bd1550970706d6d706d706de21114e30257595c01f4fa40d33fd401d0fa40fa40fa40fa00d30fd30fd401d0fa40fa40d31f3010391038103710361035103409d200d200d430d0d72c01916d93fa4001e201d72c01916d93fa4001e201d200d72c01916d93fa4001e201d31fd430d0d72c01916d93fa4001e2311111111311111111111211110f11100f10ef10de10cd58001010bc10ab109a1089036011128020d721f8422fc70593216eb39170e28e845612db3c923070e2e3001110111211100f11110f0e11100e551ddb3c905a7203c2820186a0f80120206ef2d0801111111211111110111111100f11100f10ef10de10cd10bc10ab109a108910781067105610451034111341305613db3c326d268e948bc52657475726e656420676173801111401db3ce30e011112011111111055e065bf5b018070804270880411170410246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb009304d21112d70d1ff2e0822182107a3e0001ba8eba5b8200ca24f8425612c705f2f4815e3b06b316f2f40f11110f0e11100e10df10ce10bd10ac109b108a1079106810577f0710461035440302db3ce021821005138d91bae3022182107a3e0201bae302218210d53276dbba725d686a04c031d33ffa4030f8416f243032205612c7059934820186a0f8016d04de205612c70591299170e29228b39170e294f8232bb99170e2e302205612c70591259170e2e302205612c7059d018209c9c380b9917f9228b3e2923170e2e302205611c7055e63646604de30323434347f2e6d547ddcdb3c531ddb3c5121a122a1111211151112111111141111561311111110111611100f11150f0e0d11160d0c11150c0b0a11160a09111509081067105610450311160302111702011118011114db3c8bf4d61726b6574706c6163652066656582a02111801adad5f6103f61111111311115e3f0e11120e0d11130d0c11120c0b11130b0a11120a09111309081112080711130706111206051113050411120403111303021112020111130111128200916b1114db3c316c12b301111301f2f46d56111113a4a9381f52e011135613db3c1110111211100f11110f0e11100e10df10ce10bd10ac70ba600020109b108a107910681057104610354430047edb3c8b7526f79616c747982a02111601db3c011115011112a08be4f66666572206163636570746564802111102db3c8bc4f66666572206368616e6765852c0bebebe620248db3c0d11120d0c11110c0b11100b10af109e108d107c106b105a1049103847155062db3cbf7202a410235f03708042708810246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb001110111211100f11110f0e11100e551ddb3c9d72026430311111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a107910681057104610354430db3cdb3c6572000c2791319135e204988f366c22211113a4a9381f5122db3c1110111211100f11110f0e11100e10df10ce10bd10ac109b108a10791068105710461035440302db3ce059db3c1110111211100f11110f0e11100e551dc872a2670104db3c7203fe5b57128200db2625f2f481188604b314f2f4811741f8422ec705917f94f82326bee2f2f48200b5d5f8422ec705917f9df8416f24135f038209c9c380bee2f2f47f6df8422fc705b38e84f842db3cde8be4f6666657220726566756e646564852f0db3c1110111211100f11110f0e11100e10df10ce10bd10ac109b108a1079b5bf69011810681057161035044133db3c7204fc8ffa31d33f30f8422fc7058e855612db3cba923070e293206eb39170e28eca820186a0f801206ef2d0806d7080427088104510246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb00de1110111211100f11110f0e11100e551ddb3ce021c9c3726b023482107a3e0002bae3020182107a3e0003bae3025f0f5f05f2c0826c6e04fc5b813bc8f8416f24135f038210042c1d80bef2f41110111111100f11100f550e811d2a1113db3c3302b301111301f2f424b393226eb39170e28f3d02206ef2d0806d211113a4a9381f545f33db3c1111111211111110111111100f11100f10ef10de10cd10bc10ab109a108910781067105604451503db3ce0820082ab2570c8726d028e93216eb39170e2f2f4206ef2d0806d211113a4a9381f545f33db3c1111111211111110111111100f11100f10ef10de10cd10bc10ab109a1089107810671056104510341023db3cc8720384d33ffa40fa40308200ca24f8425615c705f2f4813bc8f8416f24135f038210042c1d80bef2f4215611c705e30012db3c1110111211100f11110f0e11100e551ddb3c6fcf7202fc1111111311115e3f0e11120e0d11130d0c11120c0b11130b0a11120a09111309081112080711130706111206051113050411120403111303021112020111130111148200916b1116db3c3403b301111601f2f48200c3e22592226e9170e2f2f401111401011113011110111211100f11110f0e11100e10df10ce10bd10ac70710006226eb30026109b108a1079106810571046103510247f4434011ec87f01ca00111311121111111055e07300f8011112011113ce01111001cb3fc809108f107e106d105c104b103a40fe5089ce16ce14ce58fa02cb0fcb0f01c8ce12ce12cb1fcd14ca0012ca00c858206e9430cf84809201cee258206e9430cf84809201cee212ca005003206e9430cf84809201cee213cb1fc85004206e9430cf84809201cee213cd12cdcdc9ed5404f25b09d33ffa40fa40fa40fa00d430d0d30f30f8416f2430328200e84129b3f2f4109f108e107d106c105b104a103f102e011110011111561153cbdb3c2cdb3c2fdb3c81461d2fc018917f932fc030e2917f932fc048e2f2f48175662d5613c705b3f2f4813bc8111182100bebc200be01111101f2f4550851ff75e57677030e02db3cdb3cdb3ce5e5e5003c812cb721821005f5e100bef2f48200dc1825c00092317f935115bbe2f2f40490db3c32561028db3c27b609820094be561223db3c5220a05613b9f2f4f8231111810e10a801111101a008111308107e106d0511120504111104031110035422a0f8280a56130a557178adad79006481010b220259f40b6fa192306ddf206e92306d9dd0d30fd30ffa4055206c136f03e2206eb397206ef2d0806f23e030267029028adb3c0aa4105c104b103a10291058044135db3cc87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed547ad6018088c87001ca0055b150bcce19810101cf00c80a108910781067105610451034430b509ace17ce15ce03c8ce58fa0201fa0212cb0f12ce02c8ce13cb1fcdcdcdc97b022cff008e88f4a413f4bcf2c80bed53208e8130e1ed43d97c8b020378a07d890201207e8002adb7a8fda89a1a400031c85f481020203ae01a803a1f481f481f481a803a1f481f401f401a61ff481a861a1f481a63e6020f420f220f07421582156aa1019a2aa14e0e0e0e0e0dadae0dae0da43c61bb678ae20be1ed90308c7f000221020148818302adad8ef6a268690000c7217d20408080eb806a00e87d207d207d206a00e87d207d007d006987fd206a18687d20698f98083d083c883c1d08560855aa840668aa85383838383836b6b836b83690f186ed9e2b882f87b640c08c82000224020120848602acab4ced44d0d200018e42fa40810101d700d401d0fa40fa40fa40d401d0fa40fa00fa00d30ffa40d430d0fa40d31f30107a107910783a10ac10ab55080cd1550a70707070706d6d706d706d21e30ddb3c57105f0f6c818c8500022503f8ab15ed44d0d200018e42fa40810101d700d401d0fa40fa40fa40d401d0fa40fa00fa00d30ffa40d430d0fa40d31f30107a107910783a10ac10ab55080cd1550a70707070706d6d706d706d21e30ddb3c57135713571357135713571357135713571357135713571357135713571357135713571357135713571357138c8788004c5617561756175617561756175617561756175617561756175617561756175617561756175612002c571357130d11120d0c11110c0b11100b10af5549550302adbad18ed44d0d200018e42fa40810101d700d401d0fa40fa40fa40d401d0fa40fa00fa00d30ffa40d430d0fa40d31f30107a107910783a10ac10ab55080cd1550a70707070706d6d706d706d21e30ddb3c57105f0f6c8188c8a00022304f401d072d721d200d200fa4021103450666f04f86102f862ed44d0d200018e42fa40810101d700d401d0fa40fa40fa40d401d0fa40fa00fa00d30ffa40d430d0fa40d31f30107a107910783a10ac10ab55080cd1550a70707070706d6d706d706d21e30d1119e3021117d70d1ff2e0822182107a3e0001bae302218c8f95960168db3c57181116111711161115111611151114111511141113111411131112111311121111111211111110111111100f11100f550e8d01f0fa40d33fd401d0fa40fa40fa40d401d0fa40fa00fa00d30ffa40d430d0fa40d31f30107a107910780ad200d200d200d200d200d430d0d72c01916d93fa4001e201d72c01916d93fa4001e201d200d72c01916d93fa4001e201d31fd430d0d72c01916d93fa4001e201fa00301116111811161116111711168e00501114111511141113111411131112111311121111111211111110111111100f11100f10ef10de10cd03d811178020d721f8425613c70593226eb39170e28e8321db3c923070e2e3001115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df551cc87f01ca0011181117111611151114111311121111111055e0db3cc9ed549091d4014221d749c160925b70e001d31fd33f300182105fcc3d14ba8e8401db3cba925b70e2c904fe820186a0f80121206ef2d0801116111711161115111611151114111511141113111411131112111311121111111211111110111111100f11100f10ef10de10cd10bc10ab109a108910781067105610451034111841305618db3c336d278e948bc52657475726e656420676173801111901db3ce30e02111702111611151114a0bf92940180708042708804111c0410246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb009300200000000052657475726e6564206761730014111311121111111055e001e85b8200ca24f8425617c705f2f4815e3b0ab31af2f41114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b7f0b108a10791068105710461035443012c87f01ca0011181117111611151114111311121111111055e0db3cc9ed54d4044a821005138d91bae3022182107a3e0301bae3022182107a3e0302bae3022182107a3e0303ba97a4a6b103fc31d33ffa4030f8416f243032205616c7059935820186a0f8016d05de205616c7058e45111b01111a0103111903021118020311170302111602031115030211140203111303021112020311110302111002103f102e103d102c103b102a1039102810375e32102470e30d9656185616c7059170e2922ab39170e29170e30d98999a01e01117111911171116111811161115111911151114111811141113111911131112111811121111111911111110111811100f11190f0e11180e0d11190d0c11180c0b11190b0a11180a091119090811180807111907061118060511190504111804031119030211180201111a01111bdb3ca80010561a820afaf080be04fc8f6e3334385715571657167f6d6d25925716e30d1113111711131112111611121111111511111110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d108c107b1a1059104810374615503304c87f01ca0011181117111611151114111311121111111055e0db3cc9ed54e0561b5614c70591249170e2e3029bd49c9e01e21114111811141113111711131112111611121111111511111110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d108c102b106a105910481037456459db3c011117010411160403111503111401111301041112040311110311101f104e103d50bc104a10395e70504403ac02ec57195719571970804270880411190410246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb001113111711131112111611121111111511111110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d55389da30042000000004e4654206e6f742072657475726e65643a2061736b20737570706f727404dc561b5614c7059e111a8209c9c380b9917f922ab3e293571a70e2e302561a5613c705e30202111a02011118011117db3c1113111711131112111611121111111511111110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d108c107b106a105910481037464445159fa1a2a302d2571857191114111811141113111711131112111611121111111511111110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d108c107b106a1059104810374614503305db3cc87f01ca0011181117111611151114111311121111111055e0db3cc9ed54a0d4000c2891329136e202c232571756151117a4a9381f0111190111165616db3c1113111711131112111611121111111511111110111411100f11130f0e11120e0d11110d0c11100c10bf10ae5539c87f01ca0011181117111611151114111311121111111055e0db3cc9ed54c8d4010a708042db3cd0013cc87f01ca0011181117111611151114111311121111111055e0db3cc9ed54d402fc5bf8416f243032813dcd015615c705f2f4111782009a121119db3c01111a01f2f48200f6da09b319f2f4813bc85617821007270e00bef2f47f1117821005f5e100a18209312d00a11116111811161115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df10cea8a5026810bd10ac109b109a107910681057104610354430db3cc87f01ca0011181117111611151114111311121111111055e0db3cc9ed54aad401fc31d33ffa0030f8416f243032813dcd015617c705f2f41116111811161115111711151114111811141113111711131112111811121111111711111110111811100f11170f0e11180e0d11170d0c11180c0b11170b0a11180a0911170908111808071117070611180605111705041118040311170302111802011117011119a702fe82009a12111bdb3c01111c01f2f4812b1228b3f2f481250e11185611ba01111801f2f42f821005f5e100a02897821005f5e100a0df813bc8561a22bef2f401111901a11115111811151114111711141113111611131112111511121111111411111110111311100f11120f0e11110e0d11100d10cf10be10ad109c108b107aa8a9001e2b9227b39170e294f8232db99170e203ec106910581047103645401201111901db3c38387f7f2a925718e30d1116111711161115111611151114111511141113111411131112111311121111111211111110111111100f11100f10ef10de10cd10bc10ab109a085506c87f01ca0011181117111611151114111311121111111055e0db3cc9ed54aaabd4015220821005f5e100bc8e9c8d0513dd995c9c185e5b595b9d081c995d1d5c9b995920561659db3c91a0e2be01f81117111811171116111711161115111611151114111511141113111411131112111311121111111211111110111111100f11100f10ef10de10cd10bc0a509b107810671056104510344130db3c0911170909111609091115090911140909111309091112090911110909111009109f109e109d109c109b109a556008ac04ec3036367f56135611205611db3c015612a121a1111711191117111611181116111511191115561811151114111a111411131112111a111211111110111a11100f0e111a0e0d0c111a0c0b0a111a0a0910485e33103502111a02011119db3c8bf4d61726b6574706c61636520666565852e0561201db3cadb8beae000ca8812710a9040490892f02111b01db3c1117821005f5e100a08be4465616c20636f6d706c657465648561559db3c82100aba95005618a08d04d0dbdb5b5a5d1b595b9d081c995d1d5c9b995920561459afbebeb0000e526f79616c74790288db3c8bb4465616c206368616e67658561401db3c1115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df551cbebf04a88fc931d33f30f8416f24303282009a122d9229b39170e2f2f48200b5d5028209c9c380be12f2f4f8232dbee30fc87f01ca0011181117111611151114111311121111111055e0db3cc9ed54e0218210d53276dbbab2b3d4c201ac1117111911171116111811161115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a10791068105710461035102443007f01db3cb401d48200dad8215617c705917f95215616c705e2f2f41117111911171116111811161115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a10791068105710461035102443007001db3cb403dc30397f215618c705b396215617c705b39170e28e8321db3cde561756172e8e3b350a111a0a041119041118021117020a11160a041115041114021113020a11120a041111041110102f10ae104d4b1c1049476810456d0510344013e30d7053199a5613a0821004c4b400a0de111db5b7bb0178708042708810246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb00b6003000000000436c6f73696e67206761732072657475726e656401d03a201117111b11171116111a11161115111911151114111811141113111b11131112111a11121111111911111110111811100f111b0f0e111a0e0d11190d0c11180c0b111b0b0a111a0a09111909081118084716051119050411180440130111190111185619db3cb802f41116111811161115111711151114111811141113111711131112111811121111111711111110111811100f11170f0e11180e0d11170d0c11180c0b11170b0a11180a09111709081118080711170706111806051117050411180403111703021118020111170111188200916b1118db3c3233b301111701f2f46dcdb901ae56171117a4a9381f56120111195619db3c1115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a1079106810571046103510244300ba021adb3cf82812820afaf08071db3cc9d202fc8e611119561ac7058e30288e10111b821005f5e100a0821005f5e100a08e1a5718821005f5e100299b111b821005f5e100a0111bde1118111be28e265718821005f5e100298e162a973082100bebc2009b111b821005f5e100a0111be2de1118111be2e30d8d04d119585b0818db1bdcd9590e881c99599d5b9920561a02bcbd009057192ab391289170e299111b821005f5e100a08e1057181117111a1117821005f5e1001118e2298e1e28b3912a9170e2991118821005f5e100a099821005f5e100a01118e21118de03ec111a01db3c8d04d119585b0818db1bdcd9590e881c99599d5b992002111a0201111801db3c8bb4465616c206368616e6765801111701db3c1113111711131112111611121111111511111110111411100f11130f0e11120e0d11110d0c11100c10bf10ae109d108c107b106a10591048103746440503bebebf018c21c2008ebd717002db3c1210246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb00925f03e2c00192820898968072fb02708100827003db3c413010246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb00c00142c87001cb1f6f00016f8c6d6f8c01db3c6f2201c993216eb396016f2259ccc9e831c100b620d74a21d7499720c20022c200b18e48036f22807f22cf31ab02a105ab025155b60820c2009a20aa0215d71803ce4014de596f025341a1c20099c8016f025044a1aa028e123133c20099d430d020d74a21d749927020e2e2e85f0304fe8ffc31d33f30f8425613c7058e8421db3cba923070e293216eb39170e28ecc820186a0f80101206ef2d0806d7080427088104510246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb0001de111511171115111411161114111311151113e0c9c3c4c50038000000004e4654207472616e736665723a20676173206368616e676501781112111411121111111311111110111211100f11110f0e11100e10df551cc87f01ca0011181117111611151114111311121111111055e0db3cc9ed54d402362182107a3e0002bae3020182107a3e0003bae3025f0f5f0af2c082c6cb04fc5b813bc8f8416f24135f038210042c1d80bef2f41115111611151114111511141113111411131112111311121111111211111110111111100f11100f550e811d2a1118db3c3403b301111801f2f425b393236eb39170e2e302820082ab269456176eb39170e2f2f41116206ef2d0806d211118a4a9381f5613541033db3ccdc7c8ca02f003206ef2d0806d544115a4a9381f5613541033db3c1116111711161115111611151114111511141113111411131112111311121111111211111110111111100f11100f10ef10de10cd10bc10ab109a1089107810670506103458c87f01ca0011181117111611151114111311121111111055e0db3cc9ed54c8d40214db3cf82812708040db3cc9d2001482103932ba37aa2001b101ca1116111711161115111611151114111511141113111411131112111311121111111211111110111111100f11100f10ef10de10cd10bc10ab109a10891078106710561045103458c87f01ca0011181117111611151114111311121111111055e0db3cc9ed54d403fcd33ffa40fa40308200ca24f842561ac705f2f4813bc8f8416f24135f038210042c1d80bef2f4215615c705e30012db3c1115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df551cc87f01ca0011181117111611151114111311121111111055e0db3cc9ed54cccfd402fc1116111811161115111711151114111811141113111711131112111811121111111711111110111811100f11170f0e11180e0d11170d0c11180c0b11170b0a11180a09111709081118080711170706111806051117050411180403111703021118020111170111198200916b111bdb3c3504b301111b01f2f48200c3e226cdce0006236eb300ae93561a6e9170e2f2f402111902021118021115111711151114111611141113111511131112111411121111111311111110111211100f11110f0e11100e10df10ce10bd10ac109b108a107910681057104610357f445503010a708040db3cd0012023ab1f82107265746eba927034dedb3cd101082259db3cd201b87f6d70db3c105810471036c8555082105fcc3d145007cb1f15cb3f13cecef40001fa02cec910246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb00d3000ec87001cb00c9d001e2011117011118ce01111501cb3fc80a0911140908111308071112070611110605111005104f103e4dcb509ace17ce15ce03c8ce58fa0201fa0212cb0f12ce02c8ce13cb1fcdcdca0019ca0017ca0015ca0013ca00c858206e9430cf84809201cee258206e9430cf84809201cee212ca0058d50048206e9430cf84809201cee213cb1fc85004206e9430cf84809201cee25004fa0212cdcdcd01f65321705920f90022f9005ad76501d76582020134c8cb17cb0fcb0fcbffcbff71f90400c87401cb0212ca07cbffc9d07080407004c80182107a3e000158cb1fcb3fc910364540433010464515504403c8cf8580ca00cf8440ce01fa028069cf40025c6e016eb0935bcf819d58cf8680cf8480f400f400cf81e2f400d70008c901fb0004d88fe15b09fa40d30fd30ffa4030109b5e37106a105b104a103b4acddb3c8200f49a2b81012cbbf2f48200f8922d8103e8bbf2f42ddb3c50ac81010b0ec855205023cb0fcb0fcec9103b4ca0206e953059f45930944133f413e210591048103746504330e02182107a3e1102bae3e5dad904d48f555b09fa4030108910781067105610451034413adb3c81010b6dc8216e925b6d8e1401206ef2d0806f23550255205023cb0fcb0fcec9e241301c206e953059f45930944133f413e21089107810671056104510344130e02182107a3e1103bae3022182107a3e1104bae3dadbdc0064c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed5401f85b09d30fd30ffa0030109a108a107a106a105a104a103a4abcdb3c3434348200f49a2881012cbb952981012cbb9170e2f2f48200ad2b2a82103b9aca00bbf2f410691058104710465520c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed54e304cc8f515b09fa4030108910781067105610451034413adb3c3729db3c108910785505c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed54e02182107a3e1105bae3022182107a3e1106bae3e5ddde01aa5b09fa0030108910781067105610451034413adb3c3310891078106710561045103458c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed54e304ea8ed65b09d20030108910781067105610451034413adb3c321089107810671056104510344300c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed54e02182107a3e1107bae3022182107a3e1108bae3022182107a3e1109bae3dfe0e101985b09fa4030108910781067105610451034413adb3c3810895506c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed54e300bc5b38388128a7266eb39af84227206ef2d080c7059170e2f2f405206ef2d080086d0810571046103540145033c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed540190e3023bc0000ac1211ab08e3610795516c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed54e05f0af2c082e204445b09fa40d33ffa40fa4030109b5e37106a105b104a103b4acddb3c2ddb3c2bdb3c2ce3e5e5e4001682008aabf8422bc705f2f402fedb3c813bc8f8416f24135f038210055d4a80bef2f4547bcdc8552082107a3e11105004cb1f12cececec9c88258c000000000000000000000000101cb67ccc970fb0070804050ce7f1110c8552082107a3e00035004cb1f12cb3fcecec9104c103b4de010246d50436d03c8cf8580ca00cf8440ce01fa028069cf40025c6e01e5e600188200e15801fa4430c000f2f400ac6eb0935bcf819d58cf8680cf8480f400f400cf81e2f400c901fb00105910481037464405c87f01ca005590509ace5007206e9430cf84809201cee215ce13cb0fcb0f01fa02c858fa0212ca0012cb3f12f400cdc9ed540a2814e9');
    const builder = beginCell();
    builder.storeUint(0, 1);
    initMarketplace_init_args({ $$type: 'Marketplace_init_args', owner, feeWallet })(builder);
    const __data = builder.endCell();
    return { code: __code, data: __data };
}

export const Marketplace_errors = {
    2: { message: "Stack underflow" },
    3: { message: "Stack overflow" },
    4: { message: "Integer overflow" },
    5: { message: "Integer out of expected range" },
    6: { message: "Invalid opcode" },
    7: { message: "Type check error" },
    8: { message: "Cell overflow" },
    9: { message: "Cell underflow" },
    10: { message: "Dictionary error" },
    11: { message: "'Unknown' error" },
    12: { message: "Fatal error" },
    13: { message: "Out of gas error" },
    14: { message: "Virtualization error" },
    32: { message: "Action list is invalid" },
    33: { message: "Action list is too long" },
    34: { message: "Action is invalid or not supported" },
    35: { message: "Invalid source address in outbound message" },
    36: { message: "Invalid destination address in outbound message" },
    37: { message: "Not enough Toncoin" },
    38: { message: "Not enough extra currencies" },
    39: { message: "Outbound message does not fit into a cell after rewriting" },
    40: { message: "Cannot process a message" },
    41: { message: "Library reference is null" },
    42: { message: "Library change action error" },
    43: { message: "Exceeded maximum number of cells in the library or the maximum depth of the Merkle tree" },
    50: { message: "Account state size exceeded limits" },
    128: { message: "Null reference exception" },
    129: { message: "Invalid serialization prefix" },
    130: { message: "Invalid incoming message" },
    131: { message: "Constraints error" },
    132: { message: "Access denied" },
    133: { message: "Contract stopped" },
    134: { message: "Invalid argument" },
    135: { message: "Code of a contract was not found" },
    136: { message: "Invalid standard address" },
    138: { message: "Not a basechain address" },
    5953: { message: "Only buyer before expiry" },
    6278: { message: "Closed" },
    7466: { message: "Return in progress, try again shortly" },
    9486: { message: "Price mismatch" },
    10407: { message: "Not pending owner" },
    11026: { message: "Already paid" },
    11447: { message: "Price too low" },
    15304: { message: "Not enough TON" },
    15821: { message: "Only buyer" },
    17949: { message: "Bad duration" },
    24123: { message: "Already deployed" },
    30054: { message: "Buyer is seller" },
    33451: { message: "Nothing to deliver" },
    35499: { message: "Only owner" },
    37227: { message: "Return in progress" },
    38078: { message: "Price too low for fees" },
    39442: { message: "Deal not open" },
    44331: { message: "Min fee above hard cap" },
    46549: { message: "Attach more TON" },
    47675: { message: "Price changed" },
    50146: { message: "Not a stray" },
    51748: { message: "Only registry" },
    54288: { message: "Not for sale" },
    56024: { message: "Only the parties can cancel" },
    56102: { message: "Not deployed" },
    56344: { message: "Price above cap" },
    57688: { message: "Basechain addresses only" },
    59457: { message: "Paused" },
    59867: { message: "Only seller" },
    62618: { message: "Fee above hard cap" },
    63194: { message: "Already committed" },
    63634: { message: "Royalty above hard cap" },
} as const

export const Marketplace_errors_backward = {
    "Stack underflow": 2,
    "Stack overflow": 3,
    "Integer overflow": 4,
    "Integer out of expected range": 5,
    "Invalid opcode": 6,
    "Type check error": 7,
    "Cell overflow": 8,
    "Cell underflow": 9,
    "Dictionary error": 10,
    "'Unknown' error": 11,
    "Fatal error": 12,
    "Out of gas error": 13,
    "Virtualization error": 14,
    "Action list is invalid": 32,
    "Action list is too long": 33,
    "Action is invalid or not supported": 34,
    "Invalid source address in outbound message": 35,
    "Invalid destination address in outbound message": 36,
    "Not enough Toncoin": 37,
    "Not enough extra currencies": 38,
    "Outbound message does not fit into a cell after rewriting": 39,
    "Cannot process a message": 40,
    "Library reference is null": 41,
    "Library change action error": 42,
    "Exceeded maximum number of cells in the library or the maximum depth of the Merkle tree": 43,
    "Account state size exceeded limits": 50,
    "Null reference exception": 128,
    "Invalid serialization prefix": 129,
    "Invalid incoming message": 130,
    "Constraints error": 131,
    "Access denied": 132,
    "Contract stopped": 133,
    "Invalid argument": 134,
    "Code of a contract was not found": 135,
    "Invalid standard address": 136,
    "Not a basechain address": 138,
    "Only buyer before expiry": 5953,
    "Closed": 6278,
    "Return in progress, try again shortly": 7466,
    "Price mismatch": 9486,
    "Not pending owner": 10407,
    "Already paid": 11026,
    "Price too low": 11447,
    "Not enough TON": 15304,
    "Only buyer": 15821,
    "Bad duration": 17949,
    "Already deployed": 24123,
    "Buyer is seller": 30054,
    "Nothing to deliver": 33451,
    "Only owner": 35499,
    "Return in progress": 37227,
    "Price too low for fees": 38078,
    "Deal not open": 39442,
    "Min fee above hard cap": 44331,
    "Attach more TON": 46549,
    "Price changed": 47675,
    "Not a stray": 50146,
    "Only registry": 51748,
    "Not for sale": 54288,
    "Only the parties can cancel": 56024,
    "Not deployed": 56102,
    "Price above cap": 56344,
    "Basechain addresses only": 57688,
    "Paused": 59457,
    "Only seller": 59867,
    "Fee above hard cap": 62618,
    "Already committed": 63194,
    "Royalty above hard cap": 63634,
} as const

const Marketplace_types: ABIType[] = [
    {"name":"DataSize","header":null,"fields":[{"name":"cells","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"bits","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"refs","type":{"kind":"simple","type":"int","optional":false,"format":257}}]},
    {"name":"SignedBundle","header":null,"fields":[{"name":"signature","type":{"kind":"simple","type":"fixed-bytes","optional":false,"format":64}},{"name":"signedData","type":{"kind":"simple","type":"slice","optional":false,"format":"remainder"}}]},
    {"name":"StateInit","header":null,"fields":[{"name":"code","type":{"kind":"simple","type":"cell","optional":false}},{"name":"data","type":{"kind":"simple","type":"cell","optional":false}}]},
    {"name":"Context","header":null,"fields":[{"name":"bounceable","type":{"kind":"simple","type":"bool","optional":false}},{"name":"sender","type":{"kind":"simple","type":"address","optional":false}},{"name":"value","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"raw","type":{"kind":"simple","type":"slice","optional":false}}]},
    {"name":"SendParameters","header":null,"fields":[{"name":"mode","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"body","type":{"kind":"simple","type":"cell","optional":true}},{"name":"code","type":{"kind":"simple","type":"cell","optional":true}},{"name":"data","type":{"kind":"simple","type":"cell","optional":true}},{"name":"value","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"to","type":{"kind":"simple","type":"address","optional":false}},{"name":"bounce","type":{"kind":"simple","type":"bool","optional":false}}]},
    {"name":"MessageParameters","header":null,"fields":[{"name":"mode","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"body","type":{"kind":"simple","type":"cell","optional":true}},{"name":"value","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"to","type":{"kind":"simple","type":"address","optional":false}},{"name":"bounce","type":{"kind":"simple","type":"bool","optional":false}}]},
    {"name":"DeployParameters","header":null,"fields":[{"name":"mode","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"body","type":{"kind":"simple","type":"cell","optional":true}},{"name":"value","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"bounce","type":{"kind":"simple","type":"bool","optional":false}},{"name":"init","type":{"kind":"simple","type":"StateInit","optional":false}}]},
    {"name":"StdAddress","header":null,"fields":[{"name":"workchain","type":{"kind":"simple","type":"int","optional":false,"format":8}},{"name":"address","type":{"kind":"simple","type":"uint","optional":false,"format":256}}]},
    {"name":"VarAddress","header":null,"fields":[{"name":"workchain","type":{"kind":"simple","type":"int","optional":false,"format":32}},{"name":"address","type":{"kind":"simple","type":"slice","optional":false}}]},
    {"name":"BasechainAddress","header":null,"fields":[{"name":"hash","type":{"kind":"simple","type":"int","optional":true,"format":257}}]},
    {"name":"NftTransfer","header":1607220500,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"newOwner","type":{"kind":"simple","type":"address","optional":false}},{"name":"responseDestination","type":{"kind":"simple","type":"address","optional":false}},{"name":"customPayload","type":{"kind":"simple","type":"cell","optional":true}},{"name":"forwardAmount","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"forwardPayload","type":{"kind":"simple","type":"slice","optional":false,"format":"remainder"}}]},
    {"name":"Excesses","header":3576854235,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"OwnershipAssigned","header":85167505,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"prevOwner","type":{"kind":"simple","type":"address","optional":false}},{"name":"forwardPayload","type":{"kind":"simple","type":"slice","optional":false,"format":"remainder"}}]},
    {"name":"DeployChild","header":2050883585,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"RetryDelivery","header":2050883586,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"RescueStray","header":2050883587,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"to","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"SaleConfig","header":null,"fields":[{"name":"seller","type":{"kind":"simple","type":"address","optional":false}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"collection","type":{"kind":"simple","type":"address","optional":false}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"feeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyAddr","type":{"kind":"simple","type":"address","optional":false}},{"name":"feeWallet","type":{"kind":"simple","type":"address","optional":false}},{"name":"maxPrice","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"OfferConfig","header":null,"fields":[{"name":"buyer","type":{"kind":"simple","type":"address","optional":false}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"collection","type":{"kind":"simple","type":"address","optional":false}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"feeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyAddr","type":{"kind":"simple","type":"address","optional":false}},{"name":"feeWallet","type":{"kind":"simple","type":"address","optional":false}},{"name":"expiry","type":{"kind":"simple","type":"uint","optional":false,"format":32}}]},
    {"name":"DealConfig","header":null,"fields":[{"name":"seller","type":{"kind":"simple","type":"address","optional":false}},{"name":"buyer","type":{"kind":"simple","type":"address","optional":false}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"collection","type":{"kind":"simple","type":"address","optional":false}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"fee","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"royaltyBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyAddr","type":{"kind":"simple","type":"address","optional":false}},{"name":"feeWallet","type":{"kind":"simple","type":"address","optional":false}},{"name":"expiry","type":{"kind":"simple","type":"uint","optional":false,"format":32}}]},
    {"name":"Buy","header":2050883841,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"expectedPrice","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"CancelSale","header":2050883842,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"ChangePrice","header":2050883843,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"newPrice","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"SaleState","header":null,"fields":[{"name":"registry","type":{"kind":"simple","type":"address","optional":false}},{"name":"id","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"cfg","type":{"kind":"simple","type":"SaleConfig","optional":false}},{"name":"deployed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"active","type":{"kind":"simple","type":"bool","optional":false}},{"name":"closed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nftTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"Sale$Data","header":null,"fields":[{"name":"registry","type":{"kind":"simple","type":"address","optional":false}},{"name":"id","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"cfg","type":{"kind":"simple","type":"SaleConfig","optional":false}},{"name":"deployed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"active","type":{"kind":"simple","type":"bool","optional":false}},{"name":"closed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nftTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"strayFrom","type":{"kind":"simple","type":"address","optional":true}},{"name":"nftRescued","type":{"kind":"simple","type":"bool","optional":false}},{"name":"returningTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"returnSeq","type":{"kind":"simple","type":"uint","optional":false,"format":32}},{"name":"owedTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"CloseOffer","header":2050884097,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"OfferState","header":null,"fields":[{"name":"registry","type":{"kind":"simple","type":"address","optional":false}},{"name":"id","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"cfg","type":{"kind":"simple","type":"OfferConfig","optional":false}},{"name":"deployed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"closed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nftTo","type":{"kind":"simple","type":"address","optional":true}}]},
    {"name":"Offer$Data","header":null,"fields":[{"name":"registry","type":{"kind":"simple","type":"address","optional":false}},{"name":"id","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"cfg","type":{"kind":"simple","type":"OfferConfig","optional":false}},{"name":"deployed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"closed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nftTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"strayFrom","type":{"kind":"simple","type":"address","optional":true}},{"name":"nftRescued","type":{"kind":"simple","type":"bool","optional":false}},{"name":"returningTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"returnSeq","type":{"kind":"simple","type":"uint","optional":false,"format":32}},{"name":"owedTo","type":{"kind":"simple","type":"address","optional":true}}]},
    {"name":"DealCommit","header":2050884353,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"DealPay","header":2050884354,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"expectedPrice","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"DealClose","header":2050884355,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"DealState","header":null,"fields":[{"name":"registry","type":{"kind":"simple","type":"address","optional":false}},{"name":"id","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"cfg","type":{"kind":"simple","type":"DealConfig","optional":false}},{"name":"deployed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"sellerDeposited","type":{"kind":"simple","type":"bool","optional":false}},{"name":"buyerCommitted","type":{"kind":"simple","type":"bool","optional":false}},{"name":"buyerPaid","type":{"kind":"simple","type":"bool","optional":false}},{"name":"closed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nftTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"buyerExtra","type":{"kind":"simple","type":"int","optional":false,"format":257}}]},
    {"name":"Deal$Data","header":null,"fields":[{"name":"registry","type":{"kind":"simple","type":"address","optional":false}},{"name":"id","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"cfg","type":{"kind":"simple","type":"DealConfig","optional":false}},{"name":"deployed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"sellerDeposited","type":{"kind":"simple","type":"bool","optional":false}},{"name":"buyerCommitted","type":{"kind":"simple","type":"bool","optional":false}},{"name":"buyerPaid","type":{"kind":"simple","type":"bool","optional":false}},{"name":"closed","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nftTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"strayFrom","type":{"kind":"simple","type":"address","optional":true}},{"name":"nftRescued","type":{"kind":"simple","type":"bool","optional":false}},{"name":"returningTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"returnSeq","type":{"kind":"simple","type":"uint","optional":false,"format":32}},{"name":"owedTo","type":{"kind":"simple","type":"address","optional":true}},{"name":"buyerExtra","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"CollectionCfg","header":null,"fields":[{"name":"feeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyAddr","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"MarketConfig","header":null,"fields":[{"name":"owner","type":{"kind":"simple","type":"address","optional":false}},{"name":"pendingOwner","type":{"kind":"simple","type":"address","optional":true}},{"name":"feeWallet","type":{"kind":"simple","type":"address","optional":false}},{"name":"defaultFeeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"otcFeeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"otcMinFee","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"maxPrice","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"paused","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nextId","type":{"kind":"simple","type":"uint","optional":false,"format":64}}]},
    {"name":"CreateSale","header":2050887681,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"collection","type":{"kind":"simple","type":"address","optional":false}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"CreateOffer","header":2050887682,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"collection","type":{"kind":"simple","type":"address","optional":false}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"durationHours","type":{"kind":"simple","type":"uint","optional":false,"format":16}}]},
    {"name":"CreateDeal","header":2050887683,"fields":[{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"buyer","type":{"kind":"simple","type":"address","optional":false}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"collection","type":{"kind":"simple","type":"address","optional":false}},{"name":"price","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"durationHours","type":{"kind":"simple","type":"uint","optional":false,"format":16}}]},
    {"name":"SetCollection","header":2050887937,"fields":[{"name":"collection","type":{"kind":"simple","type":"address","optional":false}},{"name":"feeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"royaltyAddr","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"RemoveCollection","header":2050887938,"fields":[{"name":"collection","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"SetFees","header":2050887939,"fields":[{"name":"defaultFeeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"otcFeeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"otcMinFee","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"SetFeeWallet","header":2050887940,"fields":[{"name":"feeWallet","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"SetMaxPrice","header":2050887941,"fields":[{"name":"maxPrice","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}}]},
    {"name":"SetPaused","header":2050887942,"fields":[{"name":"paused","type":{"kind":"simple","type":"bool","optional":false}}]},
    {"name":"ProposeOwner","header":2050887943,"fields":[{"name":"newOwner","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"AcceptOwner","header":2050887944,"fields":[]},
    {"name":"RescueStrayVia","header":2050887945,"fields":[{"name":"target","type":{"kind":"simple","type":"address","optional":false}},{"name":"queryId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"to","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"RescueRequested","header":2050887952,"fields":[{"name":"target","type":{"kind":"simple","type":"address","optional":false}},{"name":"nft","type":{"kind":"simple","type":"address","optional":false}},{"name":"to","type":{"kind":"simple","type":"address","optional":false}}]},
    {"name":"Marketplace$Data","header":null,"fields":[{"name":"owner","type":{"kind":"simple","type":"address","optional":false}},{"name":"pendingOwner","type":{"kind":"simple","type":"address","optional":true}},{"name":"feeWallet","type":{"kind":"simple","type":"address","optional":false}},{"name":"defaultFeeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"otcFeeBps","type":{"kind":"simple","type":"uint","optional":false,"format":16}},{"name":"otcMinFee","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"maxPrice","type":{"kind":"simple","type":"uint","optional":false,"format":"coins"}},{"name":"paused","type":{"kind":"simple","type":"bool","optional":false}},{"name":"nextId","type":{"kind":"simple","type":"uint","optional":false,"format":64}},{"name":"collections","type":{"kind":"dict","key":"address","value":"CollectionCfg","valueFormat":"ref"}}]},
]

const Marketplace_opcodes = {
    "NftTransfer": 1607220500,
    "Excesses": 3576854235,
    "OwnershipAssigned": 85167505,
    "DeployChild": 2050883585,
    "RetryDelivery": 2050883586,
    "RescueStray": 2050883587,
    "Buy": 2050883841,
    "CancelSale": 2050883842,
    "ChangePrice": 2050883843,
    "CloseOffer": 2050884097,
    "DealCommit": 2050884353,
    "DealPay": 2050884354,
    "DealClose": 2050884355,
    "CreateSale": 2050887681,
    "CreateOffer": 2050887682,
    "CreateDeal": 2050887683,
    "SetCollection": 2050887937,
    "RemoveCollection": 2050887938,
    "SetFees": 2050887939,
    "SetFeeWallet": 2050887940,
    "SetMaxPrice": 2050887941,
    "SetPaused": 2050887942,
    "ProposeOwner": 2050887943,
    "AcceptOwner": 2050887944,
    "RescueStrayVia": 2050887945,
    "RescueRequested": 2050887952,
}

const Marketplace_getters: ABIGetter[] = [
    {"name":"config","methodId":103021,"arguments":[],"returnType":{"kind":"simple","type":"MarketConfig","optional":false}},
    {"name":"collectionTerms","methodId":114955,"arguments":[{"name":"collection","type":{"kind":"simple","type":"address","optional":false}}],"returnType":{"kind":"simple","type":"CollectionCfg","optional":false}},
    {"name":"saleAddress","methodId":69535,"arguments":[{"name":"id","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"cfg","type":{"kind":"simple","type":"SaleConfig","optional":false}}],"returnType":{"kind":"simple","type":"address","optional":false}},
    {"name":"offerAddress","methodId":87845,"arguments":[{"name":"id","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"cfg","type":{"kind":"simple","type":"OfferConfig","optional":false}}],"returnType":{"kind":"simple","type":"address","optional":false}},
    {"name":"dealAddress","methodId":121104,"arguments":[{"name":"id","type":{"kind":"simple","type":"int","optional":false,"format":257}},{"name":"cfg","type":{"kind":"simple","type":"DealConfig","optional":false}}],"returnType":{"kind":"simple","type":"address","optional":false}},
]

export const Marketplace_getterMapping: { [key: string]: string } = {
    'config': 'getConfig',
    'collectionTerms': 'getCollectionTerms',
    'saleAddress': 'getSaleAddress',
    'offerAddress': 'getOfferAddress',
    'dealAddress': 'getDealAddress',
}

const Marketplace_receivers: ABIReceiver[] = [
    {"receiver":"internal","message":{"kind":"empty"}},
    {"receiver":"internal","message":{"kind":"typed","type":"CreateSale"}},
    {"receiver":"internal","message":{"kind":"typed","type":"CreateOffer"}},
    {"receiver":"internal","message":{"kind":"typed","type":"CreateDeal"}},
    {"receiver":"internal","message":{"kind":"typed","type":"SetCollection"}},
    {"receiver":"internal","message":{"kind":"typed","type":"RemoveCollection"}},
    {"receiver":"internal","message":{"kind":"typed","type":"SetFees"}},
    {"receiver":"internal","message":{"kind":"typed","type":"SetFeeWallet"}},
    {"receiver":"internal","message":{"kind":"typed","type":"SetMaxPrice"}},
    {"receiver":"internal","message":{"kind":"typed","type":"SetPaused"}},
    {"receiver":"internal","message":{"kind":"typed","type":"ProposeOwner"}},
    {"receiver":"internal","message":{"kind":"typed","type":"AcceptOwner"}},
    {"receiver":"internal","message":{"kind":"typed","type":"RescueStrayVia"}},
]

export const BPS_DENOMINATOR = 10000n;
export const MAX_FEE_BPS = 300n;
export const MAX_ROYALTY_BPS = 1000n;
export const MAX_OTC_MIN_FEE = 1000000000n;
export const MIN_PRICE = 100000000n;
export const MIN_RESERVE = 10000000n;
export const NFT_TRANSFER_VALUE = 50000000n;
export const TRADE_GAS = 100000000n;
export const COMMITMENT = 100000000n;
export const CREATE_GAS = 50000000n;
export const DEAL_CREATE_GAS = 100000000n;
export const PAY_GAS_REFUND = 80000000n;
export const RETRY_GAS = 70000000n;
export const COMMIT_GAS = 20000000n;
export const RETURN_MIN = 30000000n;
export const EXTRA_REFUND_NOW = 100000000n;
export const NOTICE_GAS_LIMIT = 100000n;
export const RETURN_TAG = 1919251566n;

export class Marketplace implements Contract {
    
    public static readonly storageReserve = 0n;
    public static readonly errors = Marketplace_errors_backward;
    public static readonly opcodes = Marketplace_opcodes;
    
    static async init(owner: Address, feeWallet: Address) {
        return await Marketplace_init(owner, feeWallet);
    }
    
    static async fromInit(owner: Address, feeWallet: Address) {
        const __gen_init = await Marketplace_init(owner, feeWallet);
        const address = contractAddress(0, __gen_init);
        return new Marketplace(address, __gen_init);
    }
    
    static fromAddress(address: Address) {
        return new Marketplace(address);
    }
    
    readonly address: Address; 
    readonly init?: { code: Cell, data: Cell };
    readonly abi: ContractABI = {
        types:  Marketplace_types,
        getters: Marketplace_getters,
        receivers: Marketplace_receivers,
        errors: Marketplace_errors,
    };
    
    constructor(address: Address, init?: { code: Cell, data: Cell }) {
        this.address = address;
        this.init = init;
    }
    
    async send(provider: ContractProvider, via: Sender, args: { value: bigint, bounce?: boolean| null | undefined }, message: null | CreateSale | CreateOffer | CreateDeal | SetCollection | RemoveCollection | SetFees | SetFeeWallet | SetMaxPrice | SetPaused | ProposeOwner | AcceptOwner | RescueStrayVia) {
        
        let body: Cell | null = null;
        if (message === null) {
            body = new Cell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'CreateSale') {
            body = beginCell().store(storeCreateSale(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'CreateOffer') {
            body = beginCell().store(storeCreateOffer(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'CreateDeal') {
            body = beginCell().store(storeCreateDeal(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'SetCollection') {
            body = beginCell().store(storeSetCollection(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'RemoveCollection') {
            body = beginCell().store(storeRemoveCollection(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'SetFees') {
            body = beginCell().store(storeSetFees(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'SetFeeWallet') {
            body = beginCell().store(storeSetFeeWallet(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'SetMaxPrice') {
            body = beginCell().store(storeSetMaxPrice(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'SetPaused') {
            body = beginCell().store(storeSetPaused(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'ProposeOwner') {
            body = beginCell().store(storeProposeOwner(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'AcceptOwner') {
            body = beginCell().store(storeAcceptOwner(message)).endCell();
        }
        if (message && typeof message === 'object' && !(message instanceof Slice) && message.$$type === 'RescueStrayVia') {
            body = beginCell().store(storeRescueStrayVia(message)).endCell();
        }
        if (body === null) { throw new Error('Invalid message type'); }
        
        await provider.internal(via, { ...args, body: body });
        
    }
    
    async getConfig(provider: ContractProvider) {
        const builder = new TupleBuilder();
        const source = (await provider.get('config', builder.build())).stack;
        const result = loadGetterTupleMarketConfig(source);
        return result;
    }
    
    async getCollectionTerms(provider: ContractProvider, collection: Address) {
        const builder = new TupleBuilder();
        builder.writeAddress(collection);
        const source = (await provider.get('collectionTerms', builder.build())).stack;
        const result = loadGetterTupleCollectionCfg(source);
        return result;
    }
    
    async getSaleAddress(provider: ContractProvider, id: bigint, cfg: SaleConfig) {
        const builder = new TupleBuilder();
        builder.writeNumber(id);
        builder.writeTuple(storeTupleSaleConfig(cfg));
        const source = (await provider.get('saleAddress', builder.build())).stack;
        const result = source.readAddress();
        return result;
    }
    
    async getOfferAddress(provider: ContractProvider, id: bigint, cfg: OfferConfig) {
        const builder = new TupleBuilder();
        builder.writeNumber(id);
        builder.writeTuple(storeTupleOfferConfig(cfg));
        const source = (await provider.get('offerAddress', builder.build())).stack;
        const result = source.readAddress();
        return result;
    }
    
    async getDealAddress(provider: ContractProvider, id: bigint, cfg: DealConfig) {
        const builder = new TupleBuilder();
        builder.writeNumber(id);
        builder.writeTuple(storeTupleDealConfig(cfg));
        const source = (await provider.get('dealAddress', builder.build())).stack;
        const result = source.readAddress();
        return result;
    }
    
}