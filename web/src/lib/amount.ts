import { formatUnits, parseUnits } from "viem";
import { Notice } from "./notice.ts";

export const DECIMALS = 6;
const MAX_UINT64 = 2n ** 64n - 1n;

/** Parse a user-typed token amount into base units, or throw a message fit to show. */
export function toUnits(text: string): bigint {
  const trimmed = text.trim().replace(/,(?=\d{3}(\D|$))/g, "");
  if (!/^\d+(\.\d{1,6})?$/.test(trimmed)) throw new Notice("Enter a positive number with up to 6 decimals");
  const units = parseUnits(trimmed, DECIMALS);
  if (units === 0n) throw new Notice("Enter an amount above zero");
  if (units > MAX_UINT64) throw new Notice("That amount is too large");
  return units;
}

export function fromUnits(units: bigint): string {
  const [whole = "0", fraction] = formatUnits(units, DECIMALS).split(".");
  const grouped = BigInt(whole).toLocaleString("en-US");
  return fraction ? `${grouped}.${fraction}` : grouped;
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
