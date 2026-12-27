import { useState } from "react";
import { MotionConfig } from "motion/react";
import type { Deployment } from "../lib/deployment";
import type { Lot } from "../lib/useLots";
import { useNow } from "../lib/useNow";
import { LotCard } from "./LotCard";

const PAGE = 10;

interface Props {
  deployment: Deployment;
  /** Undefined while the chain has not answered. */
  lots: Lot[] | undefined;
  /** When the chain last answered, in milliseconds. */
  readAt: number;
  error: Error | null;
  /** Said when there is nothing to list. */
  empty: string;
}

export function Lots({ deployment, lots, readAt, error, empty }: Props) {
  const now = useNow();
  const [shown, setShown] = useState(PAGE);
  if (!lots) {
    return error ? (
      <p className="failed" role="status">
        BSC testnet is not answering, so the lots cannot be shown. This page keeps trying.
      </p>
    ) : (
      <p className="muted">Reading the lots from BSC testnet</p>
    );
  }
  if (lots.length === 0) return <p className="sheet hint">{empty}</p>;
  const open = lots.filter(({ settled, deadline }) => !settled && now < deadline).length;
  return (
    <MotionConfig reducedMotion="user">
      <p className="hint">
        {open === 0 ? "None is open for bids now." : `${open} open for bids.`} Updated from BSC testnet at {new Date(readAt).toLocaleTimeString("en-GB")}, and
        again every 15 seconds.
      </p>
      <ol className="lots">
        {lots.slice(0, shown).map((lot) => (
          <LotCard key={lot.id.toString()} deployment={deployment} lot={lot} />
        ))}
      </ol>
      {lots.length > shown && (
        <button type="button" className="btn dark" onClick={() => setShown(shown + PAGE)}>
          Show older lots
        </button>
      )}
    </MotionConfig>
  );
}
