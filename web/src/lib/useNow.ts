import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { bscTestnet } from "viem/chains";

/** Below this, the difference is only the time a block takes to arrive. */
const DRIFT = 30;

/**
 * Current Unix time in seconds, refreshed every second for countdowns. The contract goes by the time of the
 * chain, so a computer whose clock is wrong follows the chain.
 */
export function useNow(): number {
  const client = usePublicClient({ chainId: bscTestnet.id });
  const { data: ahead = 0 } = useQuery({
    queryKey: ["chain-clock"],
    queryFn: async () => (client ? Number((await client.getBlock()).timestamp) - Date.now() / 1000 : 0),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return Math.abs(ahead) > DRIFT ? now + ahead : now;
}
