import { useAccount, usePublicClient, useWriteContract } from "wagmi";
import type { Abi, Address } from "viem";
import { bscTestnet } from "viem/chains";
import { withMargin } from "./gas";

interface Call {
  address: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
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
    const estimate = await client.estimateContractGas({ ...call, account });
    const hash = await writeContract({ ...call, chainId: bscTestnet.id, gas: withMargin(estimate) });
    const receipt = await client.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("The transaction reverted");
    return receipt;
  };
}
