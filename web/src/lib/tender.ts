export const BUYERS = ["A", "B", "C", "D"] as const;
/** Who is looking at the table. */
export type Seat = "outsider" | "seller" | "buyer";

export const BLOCK = "500 tBNBx";
/** The seller's minimum. The contract calls it the reserve. */
export const FLOOR = 298_000;
export const YOURS = 1;
export const PAINT = ["#24489e", "#e8a41c", "#1d6a50", "#6b2a5b"];

export const bidsWith = (yours: number) => [296_500, yours, 299_000, 297_400];
export const money = (value: number) => value.toLocaleString("en-US");

export interface Weighing {
  challenger: string;
  holder: string;
  /** True when the challenger is strictly heavier, the contract's `FHE.gt`. */
  heavier: boolean;
  best: number;
}

/** Follows BlindRFQ.sol: quotes are compared as they arrive, a tie keeps the earlier one. */
export function weigh(bids: number[]): { steps: Weighing[]; winner: number; sold: boolean } {
  let best = 0;
  const steps: Weighing[] = [];
  for (let i = 1; i < bids.length; i++) {
    const heavier = bids[i] > bids[best];
    steps.push({ challenger: BUYERS[i], holder: BUYERS[best], heavier, best: heavier ? i : best });
    if (heavier) best = i;
  }
  return { steps, winner: best, sold: bids[best] >= FLOOR };
}
