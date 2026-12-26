import chain from "../assets/box/chain.webp";
import closed from "../assets/box/closed.webp";
import red from "../assets/box/open-red.webp";
import white from "../assets/box/open-white.webp";

/** A red card marks the winning bid, a white one a bid that lost. */
export type Tone = "red" | "white";

export const PICTURES = { chain, closed, red, white };

/** Buyer B's door swinging open, rendered once per card colour. */
export const DOOR_FRAMES: Record<Tone, string[]> = {
  red: Object.values(import.meta.glob<string>("../assets/box/red-*.webp", { eager: true, query: "?url", import: "default" })),
  white: Object.values(import.meta.glob<string>("../assets/box/white-*.webp", { eager: true, query: "?url", import: "default" })),
};
