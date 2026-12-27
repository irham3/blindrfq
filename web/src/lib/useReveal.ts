import { useState } from "react";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useZamaSDK } from "@zama-fhe/react-sdk";
import { useAccount } from "wagmi";
import type { Hex } from "viem";
import { deployment } from "./deployment";
import { explain } from "./explain";
import { Notice, within } from "./notice";

const REVEAL = "reveal";
const NOTHING = `0x${"0".repeat(64)}`;
const WALLET_LIMIT = 180_000;

/** The contract stores this code for an amount it has never had. */
export const isEmpty = (handle: Hex) => handle === NOTHING;

/** Reads the chain again. An opened amount never changes, so it is not asked for again. */
export const refresh = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== REVEAL });

/** Opens encrypted values for the connected wallet. The wallet signs the first time, without a fee. */
export function useOpen() {
  const sdk = useZamaSDK();
  return async (handles: readonly Hex[]) => {
    if (!deployment) throw new Notice("The contracts are not on BSC testnet yet");
    const { desk } = deployment;
    try {
      await within(
        sdk.permits.grantPermit([desk]),
        "Your wallet has not answered. Open it, look for a waiting request, then try again",
        WALLET_LIMIT,
      );
      return await within(
        sdk.decryption.decryptValues(handles.map((encryptedValue) => ({ encryptedValue, contractAddress: desk }))),
        "Zama did not answer in 90 seconds. Nothing changed on the chain. Try again in a moment",
      );
    } catch (error) {
      throw new Notice(explain(error, "Zama could not open this. Nothing changed on the chain. Try again in a moment"), { cause: error });
    }
  };
}

/** Opens encrypted values once the visitor asks, and keeps them. */
export function useReveal(handles: readonly Hex[]) {
  const open = useOpen();
  const { address } = useAccount();
  const [asked, setAsked] = useState(false);
  const query = useQuery({
    queryKey: [REVEAL, address, ...handles],
    queryFn: () => open(handles),
    enabled: asked && handles.length > 0 && !handles.some(isEmpty),
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  function show() {
    if (asked) void query.refetch();
    setAsked(true);
  }

  return { values: query.data, pending: query.isFetching, problem: query.error?.message, show };
}
