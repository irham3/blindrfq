import { isHash, type Hash } from "viem";

/** A transaction the wallet has sent and the chain has not confirmed yet. */
export interface Sent {
  hash: Hash;
  label: string;
  /** Whether it was one step of several, so there is something left to press. */
  more: boolean;
  /** When it was sent, in milliseconds. */
  at: number;
}

function isSent(value: unknown): value is Sent {
  if (typeof value !== "object" || value === null) return false;
  return (
    "hash" in value && typeof value.hash === "string" && isHash(value.hash) &&
    "label" in value && typeof value.label === "string" &&
    "more" in value && typeof value.more === "boolean" &&
    "at" in value && typeof value.at === "number"
  );
}

/** Reads the saved list. Anything that is not ours is dropped. */
export function parseSent(text: string | undefined): Sent[] {
  if (!text) return [];
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list.filter(isSent) : [];
  } catch (error) {
    console.warn("The saved list of sent transactions was damaged, so it was dropped", error);
    return [];
  }
}
