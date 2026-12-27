import { useAccount, usePublicClient } from "wagmi";
import type { Address } from "viem";
import { bscTestnet } from "viem/chains";
import { blindRFQAbi } from "../abi/BlindRFQ";
import { fromUnits } from "./amount";
import { Notice } from "./notice";
import type { Step } from "./useAction";
import { isEmpty, useOpen } from "./useReveal";

/**
 * Stops an amount the visitor does not have. The contract cannot refuse it, because a refusal
 * would show something about the balance. It counts the amount as zero instead.
 */
export function useFunds(desk: Address) {
  const { address } = useAccount();
  const client = usePublicClient({ chainId: bscTestnet.id });
  const open = useOpen();
  return async (token: { address: Address; symbol: string }, amount: bigint, step: Step) => {
    if (!client || !address) throw new Notice("Connect a wallet first");
    step("Checking your balance. If your wallet asks for a signature, it has no fee");
    const handle = await client.readContract({ address: desk, abi: blindRFQAbi, functionName: "balanceOf", args: [address, token.address] });
    const held = isEmpty(handle) ? 0n : (await open([handle]))[handle];
    if (typeof held !== "bigint") throw new Notice("Zama could not open your balance. Nothing was sent. Try again in a moment");
    if (held < amount) {
      throw new Notice(`You have ${fromUnits(held)} ${token.symbol} deposited, and this needs ${fromUnits(amount)}. Nothing was sent. Deposit more in Balances`);
    }
  };
}
