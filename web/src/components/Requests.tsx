import { useState } from "react";
import { useReadContract } from "wagmi";
import { MotionConfig } from "motion/react";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { RequestCard } from "./RequestCard";

const PAGE = 10;

export function Requests({ deployment }: { deployment: Deployment }) {
  const [shown, setShown] = useState(PAGE);
  const count = useReadContract({
    address: deployment.desk,
    abi: blindRFQAbi,
    functionName: "requestCount",
    query: { refetchInterval: 15_000 },
  });
  const total = Number(count.data ?? 0n);
  const ids = Array.from({ length: Math.min(total, shown) }, (_, offset) => BigInt(total - offset));

  return (
    <section aria-labelledby="requests-title">
      <h2 id="requests-title">Requests</h2>
      {count.error && <p className="failed">Could not read the desk: {count.error.message.split("\n")[0]}</p>}
      {count.isPending && <p className="muted">Reading the desk</p>}
      {count.data === 0n && <p className="muted">No requests yet. Deposit a block, then seal your first one.</p>}
      <MotionConfig reducedMotion="user">
        <ol className="requests">
          {ids.map((id) => (
            <RequestCard key={id.toString()} deployment={deployment} id={id} />
          ))}
        </ol>
      </MotionConfig>
      {total > shown && (
        <button type="button" className="quiet" onClick={() => setShown(shown + PAGE)}>
          Show older requests
        </button>
      )}
    </section>
  );
}
