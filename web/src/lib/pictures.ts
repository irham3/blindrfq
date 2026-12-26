import chain from "../assets/box/chain.webp";
import closed from "../assets/box/closed.webp";
import red from "../assets/box/open-red.webp";
import white from "../assets/box/open-white.webp";
import largeClosed from "../assets/box/solo-closed.webp";
import largeRed from "../assets/box/solo-open.webp";

/** A red card marks the winning bid, a white one a bid that lost. */
export type Tone = "red" | "white";

export const PICTURES = { chain, closed, red, white };
/** The left cabinet alone, for a place where it is shown large. */
export const LARGE = { closed: largeClosed, red: largeRed };

/** Buyer B's door swinging open, rendered once per card colour. */
export const DOOR_FRAMES: Record<Tone, string[]> = {
  red: Object.values(import.meta.glob<string>("../assets/box/red-*.webp", { eager: true, query: "?url", import: "default" })),
  white: Object.values(import.meta.glob<string>("../assets/box/white-*.webp", { eager: true, query: "?url", import: "default" })),
};
