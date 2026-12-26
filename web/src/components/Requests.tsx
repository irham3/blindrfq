import { useState } from "react";
import { useReadContract } from "wagmi";
import { MotionConfig } from "motion/react";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { RequestCard } from "./RequestCard";

const PAGE = 10;

export function Requests({ deployment, invited }: { deployment: Deployment; invited: bigint | undefined }) {
  const [shown, setShown] = useState(PAGE);
  const count = useReadContract({
    address: deployment.desk,
    abi: blindRFQAbi,
    functionName: "requestCount",
    query: { refetchInterval: 15_000 },
  });
  const total = Number(count.data ?? 0n);
  const [onlyInvited, setOnlyInvited] = useState(invited !== undefined);
  const newest = Array.from({ length: Math.min(total, shown) }, (_, offset) => BigInt(total - offset));
  const missing = invited !== undefined && count.data !== undefined && invited > count.data;
  const ids = onlyInvited && invited !== undefined ? (missing ? [] : [invited]) : newest;

  return (
    <section aria-labelledby="requests-title">
      <h2 id="requests-title">{onlyInvited ? "Your invitation" : "Lots"}</h2>
      {count.error && <p className="failed">Could not read the desk: {count.error.message.split("\n")[0]}</p>}
      {count.isPending && <p className="muted">Reading the desk</p>}
      {missing && onlyInvited && <p className="muted">Lot {invited.toString()} is not on this desk. Ask the seller for the link again</p>}
      {count.data === 0n && !missing && <p className="muted">No lots yet. Deposit tokens, then sell your first block.</p>}
      <MotionConfig reducedMotion="user">
        <ol className="requests">
          {ids.map((id) => (
            <RequestCard key={id.toString()} deployment={deployment} id={id} />
          ))}
        </ol>
      </MotionConfig>
      {onlyInvited && (
        <button type="button" className="btn dark" onClick={() => setOnlyInvited(false)}>
          Show every lot
        </button>
      )}
      {!onlyInvited && total > shown && (
        <button type="button" className="btn dark" onClick={() => setShown(shown + PAGE)}>
          Show older lots
        </button>
      )}
    </section>
  );
}
