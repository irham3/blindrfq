import { BUYERS, money, opens, plateCode, type Outcome, type Role } from "../lib/sale";

interface Props {
  outcome: Outcome;
  /** Who is looking: a side of the sale, or everyone else on the chain. */
  viewer: Role | "chain";
}

/** The four boxes without WebGL. CSS shows them only when the 3D view is missing. */
export function FlatBoxes({ outcome, viewer }: Props) {
  return (
    <div className="flat" aria-hidden="true">
      {BUYERS.map((letter, buyer) => {
        const open = viewer !== "chain" && opens(buyer, viewer, outcome);
        const wins = open && outcome.sold && buyer === outcome.winner;
        return (
          <div key={letter} className={wins ? "up hit" : open ? "up" : undefined}>
            <b>{letter}</b>
            {open ? money(outcome.bids[buyer] ?? 0) : viewer === "chain" ? plateCode(buyer) : "locked"}
          </div>
        );
      })}
    </div>
  );
}
