import { useDecryptValues } from "@zama-fhe/react-sdk";
import type { Hex } from "viem";
import { deployment } from "./deployment";

/** The clear value of a yes/no handle, once a `Sealed` for it has opened it. Never decrypts by itself. */
export function useSealedFlag(handle: Hex): boolean | undefined {
  const values = useDecryptValues(
    deployment ? [{ encryptedValue: handle, contractAddress: deployment.desk }] : [],
    { enabled: false },
  );
  const clear = values.data?.[handle];
  return typeof clear === "boolean" ? clear : undefined;
}
