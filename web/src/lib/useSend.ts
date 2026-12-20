import { usePublicClient, useWriteContract } from "wagmi";
import { bscTestnet } from "viem/chains";

type Write = ReturnType<typeof useWriteContract>["writeContractAsync"];

/** Send a transaction and wait until it is mined, so the next read sees its effect. */
export function useSend() {
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  return async (request: Parameters<Write>[0]) => {
    if (!client) throw new Error("No RPC client for this chain");
    const hash = await writeContractAsync({ ...request, chainId: bscTestnet.id } as Parameters<Write>[0]);
    const receipt = await client.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("The transaction reverted");
    return receipt;
  };
}
