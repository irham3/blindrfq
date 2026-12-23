import { useAccount, usePublicClient, useWriteContract } from "wagmi";
import { BaseError, ContractFunctionRevertedError, HttpRequestError, type Abi, type Address } from "viem";
import { bscTestnet } from "viem/chains";
import { withMargin } from "./gas";

interface Call {
  address: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
}

const REASONS: Record<string, string> = {
  AlreadyQuoted: "You already sent a quote for this request",
  AlreadySettled: "Someone settled this request already",
  DeadlineInPast: "The closing time has already passed",
  DeadlineTooFar: "Bidding can stay open for one day at most",
  DepositCapExceeded: "The desk cannot hold that much of this token",
  DuplicateMaker: "The same maker is invited twice",
  NotInvited: "This wallet was not invited to quote",
  QuotingClosed: "Bidding on this request has closed",
  QuotingOpen: "Bidding is still open. Settle after the closing time",
  WithdrawalDone: "This withdrawal was already paid out",
};

function explain(error: unknown): Error {
  if (error instanceof BaseError && error.walk((cause) => cause instanceof HttpRequestError)) {
    return new Error("Cannot reach BSC testnet. Check your connection and try again");
  }
  const revert = error instanceof BaseError ? error.walk((cause) => cause instanceof ContractFunctionRevertedError) : null;
  if (!(revert instanceof ContractFunctionRevertedError)) return error instanceof Error ? error : new Error("Something went wrong");
  const name = revert.data?.errorName ?? revert.signature ?? "no reason given";
  return new Error(REASONS[name] ?? `The contract refused this: ${name}`);
}

/** Check a transaction, send it and wait until it is mined, so the next read sees its effect. */
export function useSend() {
  const { address: account, chainId } = useAccount();
  const client = usePublicClient({ chainId: bscTestnet.id });
  const { mutateAsync: writeContract } = useWriteContract();

  return async (call: Call) => {
    if (!client) throw new Error("No RPC client for this chain");
    if (chainId !== bscTestnet.id) throw new Error("Switch your wallet to BSC testnet first");
    // The estimate is also a dry run, so a refusal is named before the wallet asks for a signature.
    const estimate = await client.estimateContractGas({ ...call, account }).catch((error: unknown) => {
      throw explain(error);
    });
    const hash = await writeContract({ ...call, chainId: bscTestnet.id, gas: withMargin(estimate) });
    const receipt = await client.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("The transaction reverted");
    return receipt;
  };
}
