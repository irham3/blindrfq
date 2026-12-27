import { useReadContract, useReadContracts } from "wagmi";
import type { Address } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "./deployment";

/** What everyone can read about a lot. The contract calls the seller a taker and a buyer a maker. */
export interface Lot {
  id: bigint;
  seller: Address;
  buyers: readonly Address[];
  /** Unix time in seconds. */
  deadline: number;
  settled: boolean;
}

/** Every lot on the desk, newest first. Needs no wallet. */
export function useLots({ desk, base, quote }: Deployment) {
  const contract = { address: desk, abi: blindRFQAbi } as const;
  const count = useReadContract({ ...contract, functionName: "requestCount", query: { refetchInterval: 15_000 } });
  const total = Number(count.data ?? 0n);
  // Reads every lot: fine for a testnet desk, a mainnet one would index the events.
  const reads = useReadContracts({
    contracts: Array.from({ length: total }, (_, offset) => ({
      ...contract,
      functionName: "getRequest" as const,
      args: [BigInt(total - offset)] as const,
    })),
    query: { refetchInterval: 15_000 },
  });
  // A dead connection comes back as one failed entry per lot, which must not read as an empty desk.
  const unread = reads.data?.find(({ error }) => error)?.error;
  const lots = unread ? undefined : reads.data?.flatMap(({ result }, offset): Lot[] => {
    if (!result) return [];
    const [seller, baseToken, quoteToken, deadline, settled, buyers] = result;
    // Anyone can open a request with any token pair. Showing one with other tokens under our
    // symbols could talk a buyer into paying for a worthless block, so only our pair is listed.
    if (baseToken !== base.address || quoteToken !== quote.address) return [];
    return [{ id: BigInt(total - offset), seller, buyers, deadline: Number(deadline), settled }];
  });
  const known = count.data === undefined ? undefined : total === 0 ? [] : lots;
  // Reads of single lots do not run while there are none, so the count then says when the desk was read.
  const readAt = reads.dataUpdatedAt || count.dataUpdatedAt;
  return { lots: known, readAt, error: count.failureReason ?? unread ?? reads.failureReason };
}
