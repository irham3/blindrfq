import { useState } from "react";
import { MotionConfig } from "motion/react";
import type { Deployment } from "../lib/deployment";
import type { Lot } from "../lib/useLots";
import { LotCard } from "./LotCard";

const PAGE = 10;

interface Props {
  deployment: Deployment;
  /** Undefined while the chain has not answered. */
  lots: Lot[] | undefined;
  error: Error | null;
  /** Said when there is nothing to list. */
  empty: string;
}

export function Lots({ deployment, lots, error, empty }: Props) {
  const [shown, setShown] = useState(PAGE);
  if (!lots) {
    return error ? (
      <p className="failed">Could not read the desk: {error.message.split("\n")[0]}</p>
    ) : (
      <p className="muted">Reading the lots from BSC testnet</p>
    );
  }
  if (lots.length === 0) return <p className="sheet hint">{empty}</p>;
  return (
    <MotionConfig reducedMotion="user">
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
