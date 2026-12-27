import { BaseError, ContractFunctionRevertedError, HttpRequestError, InsufficientFundsError, UserRejectedRequestError } from "viem";

const REASONS: Record<string, string> = {
  AlreadyQuoted: "You already sent a bid for this lot",
  AlreadySettled: "Someone closed this sale already",
  DeadlineInPast: "The closing time has already passed",
  DeadlineTooFar: "Bidding can stay open for one day at most",
  DepositCapExceeded: "BlindRFQ cannot hold that much of this token",
  DuplicateMaker: "The same buyer is invited twice",
  NotInvited: "This wallet was not invited to bid",
  QuotingClosed: "Bidding on this lot has closed",
  QuotingOpen: "Bidding is still open. Pick the winner after the closing time",
  WithdrawalDone: "This withdrawal was already paid out",
};

/** Any failure in one sentence a visitor can act on. */
export function explain(error: unknown): string {
  if (!(error instanceof Error)) return "Something went wrong. Try again";
  if (error instanceof BaseError) {
    if (error.walk((cause) => cause instanceof HttpRequestError)) return "BSC testnet is not answering. Try again in a moment";
    if (error.walk((cause) => cause instanceof UserRejectedRequestError)) return "You declined it in your wallet, so nothing was sent";
    if (error.walk((cause) => cause instanceof InsufficientFundsError)) return "There is too little tBNB in the wallet to pay the fee";
    const revert = error.walk((cause) => cause instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName ?? revert.signature ?? "no reason given";
      return REASONS[name] ?? `The contract refused this: ${name}`;
    }
  }
  // Browsers word a dead connection differently. Everything that is not the chain goes to Zama.
  if (/^fetch .* failed|failed to fetch|networkerror|load failed/i.test(error.message)) return "Zama's servers are not answering. Try again in a moment";
  if (/(http|status)\D{0,8}(429|5\d\d)/i.test(error.message)) return "Zama's servers are busy. Try again in a moment";
  if (/relayer rejected/i.test(error.message)) return "Zama refused this request. Try again in a moment";
  if (/rejected|denied/i.test(error.message)) return "You declined it in your wallet, so nothing was sent";
  return error.message.split("\n")[0] ?? "Something went wrong. Try again";
}
