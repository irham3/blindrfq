import type { Address } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import { mockTokenAbi } from "../abi/MockToken";
import { useSend } from "./useSend";

/** Mints test tokens to the connected wallet and deposits them: three transactions. */
export function useDeposit(desk: Address) {
  const send = useSend();
  return async (token: Address, units: bigint, step: (label: string) => void) => {
    step("Minting test tokens, 1 of 3");
    await send({ address: token, abi: mockTokenAbi, functionName: "faucet", args: [units] });
    step("Allowing BlindRFQ to take them, 2 of 3");
    await send({ address: token, abi: mockTokenAbi, functionName: "approve", args: [desk, units] });
    step("Depositing them, 3 of 3");
    await send({ address: desk, abi: blindRFQAbi, functionName: "deposit", args: [token, units] });
    return "Deposited";
  };
}
