import type { Address } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import { mockTokenAbi } from "../abi/MockToken";
import { useSend } from "./useSend";

/** Mints test tokens to the connected wallet and puts them in the desk: three transactions. */
export function useDeposit(desk: Address) {
  const send = useSend();
  return async (token: Address, units: bigint, step: (label: string) => void) => {
    step("Minting test tokens, 1 of 3");
    await send({ address: token, abi: mockTokenAbi, functionName: "faucet", args: [units] });
    step("Letting the desk take them, 2 of 3");
    await send({ address: token, abi: mockTokenAbi, functionName: "approve", args: [desk, units] });
    step("Putting them in the desk, 3 of 3");
    await send({ address: desk, abi: blindRFQAbi, functionName: "deposit", args: [token, units] });
  };
}
