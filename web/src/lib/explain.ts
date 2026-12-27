import {
  BaseError,
  ContractFunctionRevertedError,
  HttpRequestError,
  InsufficientFundsError,
  ResourceUnavailableRpcError,
  TimeoutError,
  UserRejectedRequestError,
} from "viem";
import { Notice } from "./notice.ts";

const REASONS: Record<string, string> = {
  AlreadyQuoted: "You already sent a bid for this lot",
  AlreadySettled: "Someone closed this sale already",
  DeadlineInPast: "The closing time has already passed",
  DeadlineTooFar: "Bidding can stay open for one day at most",
  DepositCapExceeded: "BlindRFQ cannot hold that much of this token",
  FaucetCapExceeded: "The test token gives out 1,000,000 at a time at most",
  DuplicateMaker: "The same buyer is invited twice",
  NotInvited: "This wallet was not invited to bid",
  QuotingClosed: "Bidding on this lot has closed",
  QuotingOpen: "Bidding is still open. Pick the winner after the closing time",
  WithdrawalDone: "This withdrawal was already paid out",
};

const DECLINED = "You declined it in your wallet, so nothing happened";
const UNKNOWN = "Something went wrong here. Reload the page and check your lots and balances before you try again";

const logged = new WeakSet<Error>();

/** Any failure in words a visitor can act on. The raw error goes to the console. */
export function explain(error: unknown, unknown = UNKNOWN): string {
  if (error instanceof Notice) return error.message;
  if (!(error instanceof Error)) {
    console.error(error);
    return unknown;
  }
  // A component explains the same error again on every render.
  if (!logged.has(error)) console.error(error);
  logged.add(error);
  if (error instanceof BaseError) {
    if (error.walk((cause) => cause instanceof HttpRequestError || cause instanceof TimeoutError)) return "BSC testnet is not answering. Try again in a moment";
    if (error.walk((cause) => cause instanceof UserRejectedRequestError)) return DECLINED;
    if (error.walk((cause) => cause instanceof ResourceUnavailableRpcError)) return "Your wallet already has a request open. Click its icon and answer that one first";
    if (error.walk((cause) => cause instanceof InsufficientFundsError)) return "There is too little tBNB to pay the fee, so it was not sent";
    const revert = error.walk((cause) => cause instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      return REASONS[revert.data?.errorName ?? ""] ?? "The contract refused this, so it was not sent";
    }
  }
  // Browsers word a dead connection differently. Everything that is not the chain goes to Zama.
  if (/^fetch .* failed|failed to fetch|networkerror|load failed/i.test(error.message)) return "Zama's servers are not answering. Try again in a moment";
  if (/(http|status)\D{0,8}(429|5\d\d)/i.test(error.message)) return "Zama's servers are busy. Try again in a moment";
  if (/relayer rejected/i.test(error.message)) return "Zama refused this request. Try again in a moment";
  if (/rejected|denied/i.test(error.message)) return DECLINED;
  return unknown;
}
