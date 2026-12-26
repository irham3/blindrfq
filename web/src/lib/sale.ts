/** The example sale: the figures and ciphertexts of the first real sale on BSC testnet, 26 December 2026. */
export const BUYERS = ["A", "B", "C", "D"] as const;
export const BLOCK = 500;
/** The seller's lowest price. The contract calls it the reserve. */
export const FLOOR = 298_000;
export const BIDS = [296_500, 301_200, 299_000, 297_400] as const;
export const PRICE = 301_200;
export const HANDLES = ["0xfd08…0500", "0x0e00…0500", "0xca64…0500", "0x9a87…0500"] as const;
/** The visitor bids as buyer B. */
export const YOURS = 1;

export const money = (value: number) => Math.round(value).toLocaleString("en-US");
/** The first characters of a ciphertext, short enough for a name plate. */
export const plateCode = (buyer: number) => (HANDLES[buyer] ?? "").slice(0, 7);

export type Role = "seller" | "buyer";

export interface Terms {
  role: Role;
  size: number;
  /** The seller's lowest total. */
  floor: number;
  /** Buyer B's total. */
  mine: number;
}

export interface Outcome {
  bids: number[];
  winner: number;
  sold: boolean;
}

/** Same rule as BlindRFQ.sol: a new bid must be strictly higher, and the best must reach the seller's floor. */
export function decide({ role, size, floor, mine }: Terms): Outcome {
  const scale = size / BLOCK;
  const bids = BIDS.map((bid, buyer) => (role === "buyer" && buyer === YOURS ? mine : bid * scale));
  const winner = bids.reduce((best, bid, buyer) => (bid > (bids[best] ?? 0) ? buyer : best), 0);
  return { bids, winner, sold: (bids[winner] ?? 0) >= (role === "buyer" ? FLOOR * scale : floor) };
}

/** Whether the person looking at the boxes can open this one after the sale. */
export function opens(buyer: number, role: Role, { winner, sold }: Outcome): boolean {
  return role === "buyer" ? buyer === YOURS : sold && buyer === winner;
}
