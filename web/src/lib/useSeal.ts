import { useEncrypt } from "@zama-fhe/react-sdk";
import { useAccount } from "wagmi";
import type { Address, Hex } from "viem";
import { explain } from "./explain";
import { Notice, within } from "./notice";

/** Encrypts amounts in the browser for one contract. A failure here means nothing has left the page. */
export function useSeal(contractAddress: Address) {
  const { address } = useAccount();
  const encrypt = useEncrypt();
  return async (amounts: bigint[]): Promise<{ codes: readonly Hex[]; proof: Hex }> => {
    if (!address) throw new Notice("Connect a wallet first");
    const values = amounts.map((value) => ({ value, type: "euint64" as const }));
    try {
      const { encryptedValues, inputProof } = await within(
        encrypt.mutateAsync({ values, contractAddress, userAddress: address }),
        "Zama did not answer in 90 seconds. Try again in a moment",
      );
      return { codes: encryptedValues, proof: inputProof };
    } catch (error) {
      throw new Notice(`${explain(error)}. Nothing was sent, and your tokens did not move`, { cause: error });
    }
  };
}
