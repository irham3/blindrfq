/** Excerpts of contracts/src/BlindRFQ.sol with the encrypted work each step costs, measured by the contract tests. */
export const FUNCTIONS = [
  {
    id: "createRequest",
    name: "Open a sale",
    share: 1.8,
    units: "366,096",
    source: `function createRequest(
    RequestParams calldata params,
    externalEuint64 encryptedSize,
    externalEuint64 encryptedReserve,
    bytes calldata inputProof
) external returns (uint256 requestId) {
    _validate(params);
    requestId = ++requestCount;
    Request storage r = _requests[requestId];
    r.taker = msg.sender;
    r.baseToken = params.baseToken;
    r.quoteToken = params.quoteToken;
    r.deadline = params.deadline;
    r.makers = params.makers;
    emit RequestCreated(requestId, msg.sender, params.baseToken,
        params.quoteToken, params.deadline, params.makers);
    _openEncryptedState(r, encryptedSize, encryptedReserve, inputProof);
}`,
  },
  {
    id: "submitQuote",
    name: "Send a bid",
    share: 3.1,
    units: "628,064",
    source: `emit QuoteSubmitted(requestId, msg.sender);

euint64 quote = _debitUpTo(msg.sender, r.quoteToken,
    FHE.fromExternal(encryptedTotal, inputProof));
_quotes[requestId][msg.sender] = quote;
FHE.allowThis(quote);
FHE.allow(quote, msg.sender);

ebool better = FHE.gt(quote, r.best);
r.best = FHE.select(better, quote, r.best);
r.bestIndex = FHE.select(better, FHE.asEuint8(index), r.bestIndex);
FHE.allowThis(r.best);
FHE.allowThis(r.bestIndex);`,
  },
  {
    id: "settle",
    name: "Settle with four bids",
    share: 15.5,
    units: "3,106,224",
    source: `r.settled = true;
emit RequestSettled(requestId);

euint64 zero = FHE.asEuint64(0);
ebool filled = FHE.and(FHE.and(FHE.gt(r.best, zero),
    FHE.ge(r.best, r.reserve)), FHE.gt(r.size, zero));
r.filled = filled;
FHE.allowThis(filled);
FHE.allow(filled, r.taker);
// Quotes below the floor stay private: without a sale
// the seller learns no price and no maker.
r.best = FHE.select(filled, r.best, zero);
r.bestIndex = FHE.select(filled, r.bestIndex, FHE.asEuint8(0));
FHE.allowThis(r.best);
FHE.allowThis(r.bestIndex);
FHE.allow(r.best, r.taker);
FHE.allow(r.bestIndex, r.taker);

_credit(r.taker, r.quoteToken, FHE.select(filled, r.best, zero));
_credit(r.taker, r.baseToken, FHE.select(filled, zero, r.size));`,
  },
] as const;

export type FunctionId = (typeof FUNCTIONS)[number]["id"];
