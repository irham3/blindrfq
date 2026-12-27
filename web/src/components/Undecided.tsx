import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { TransactionNotFoundError, TransactionReceiptNotFoundError, type Address } from "viem";
import { bscTestnet } from "viem/chains";
import type { Sent } from "../lib/sent";
import { forget, useUndecided } from "../lib/sentStore";
import { refresh } from "../lib/useReveal";

/** A node may not know a new transaction for a moment. After this long it never will. */
const LOST_AFTER = 180_000;

type Decision = "confirmed" | "refused" | "lost";

function news({ label, more }: Sent, decision: Decision): string {
  if (decision === "refused") return `Refused: ${label}. Only the fee was spent.`;
  if (decision === "lost") return `No longer on BSC testnet: ${label}. It was dropped, or replaced if you sped it up in your wallet. Check your lots and balances before you try again.`;
  return more ? `Confirmed: ${label}. Press the same button again and it goes on with the next step.` : `Confirmed: ${label}.`;
}

function Watch({ sent, onDecided }: { sent: Sent; onDecided: (sent: Sent, decision: Decision) => void }) {
  const client = usePublicClient({ chainId: bscTestnet.id });
  const { hash, label, at } = sent;
  const { data } = useQuery({
    queryKey: ["sent", hash],
    queryFn: async (): Promise<Decision | "waiting"> => {
      if (!client) return "waiting";
      try {
        const { status } = await client.getTransactionReceipt({ hash });
        return status === "success" ? "confirmed" : "refused";
      } catch (error) {
        if (!(error instanceof TransactionReceiptNotFoundError)) throw error;
      }
      if (Date.now() - at < LOST_AFTER) return "waiting";
      try {
        await client.getTransaction({ hash });
        return "waiting";
      } catch (error) {
        if (error instanceof TransactionNotFoundError) return "lost";
        throw error;
      }
    },
    refetchInterval: 4000,
  });
  useEffect(() => {
    if (data && data !== "waiting") onDecided(sent, data);
  }, [data, sent, onDecided]);
  return (
    <p>
      Not confirmed yet: {label}. It is already sent, so do not send it again. This page keeps checking.{" "}
      <a href={`https://testnet.bscscan.com/tx/${hash}`} target="_blank" rel="noreferrer">
        See it on BscScan
      </a>
    </p>
  );
}

/** Picks up transactions the page lost sight of: after a reload, a closed tab or a long wait. */
export function Undecided({ account }: { account: Address }) {
  const queryClient = useQueryClient();
  const open = useUndecided(account);
  const [told, setTold] = useState<string>();
  const decide = useCallback(
    (sent: Sent, decision: Decision) => {
      forget(account, sent.hash);
      setTold(news(sent, decision));
      void refresh(queryClient);
    },
    [account, queryClient],
  );
  return (
    <div role="status">
      {(open.length > 0 || told) && (
        <div className="sheet">
          {told && <p>{told}</p>}
          {open.map((sent) => (
            <Watch key={sent.hash} sent={sent} onDecided={decide} />
          ))}
        </div>
      )}
    </div>
  );
}
