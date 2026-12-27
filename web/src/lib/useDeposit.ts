import { useAccount, usePublicClient } from "wagmi";
import type { Address } from "viem";
import { bscTestnet } from "viem/chains";
import { blindRFQAbi } from "../abi/BlindRFQ";
import { mockTokenAbi } from "../abi/MockToken";
import { Notice } from "./notice";
import type { Step } from "./useAction";
import { useSend } from "./useSend";

/** Mints what is missing and deposits it. It looks at the chain first, so after a stop it goes on where it was. */
export function useDeposit(desk: Address) {
  const { address: owner } = useAccount();
  const client = usePublicClient({ chainId: bscTestnet.id });
  const { send } = useSend();
  return async (token: Address, units: bigint, step: Step) => {
    if (!client || !owner) throw new Notice("Connect a wallet first");
    const erc20 = { address: token, abi: mockTokenAbi } as const;
    const [held, allowed] = await Promise.all([
      client.readContract({ ...erc20, functionName: "balanceOf", args: [owner] }),
      client.readContract({ ...erc20, functionName: "allowance", args: [owner, desk] }),
    ]);
    const calls = [
      ...(held < units ? [{ label: "Minting test tokens", call: { ...erc20, functionName: "faucet", args: [units - held] } }] : []),
      ...(allowed < units ? [{ label: "Allowing BlindRFQ to take them", call: { ...erc20, functionName: "approve", args: [desk, units] } }] : []),
      { label: "Depositing them", call: { address: desk, abi: blindRFQAbi, functionName: "deposit", args: [token, units] } },
    ];
    for (const [index, { label, call }] of calls.entries()) {
      await send(call, { step, label: `${label}, ${index + 1} of ${calls.length}`, more: index + 1 < calls.length });
    }
    return "Deposited";
  };
}
