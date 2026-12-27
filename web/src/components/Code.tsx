import { LockKey } from "@phosphor-icons/react";
import type { Hex } from "viem";

/** An encrypted value as anyone else sees it: the start and end of the code the contract stores. */
export function Code({ handle }: { handle: Hex }) {
  return (
    <span className="cover" title={handle}>
      <LockKey weight="fill" aria-label="Encrypted" />
      {handle.slice(0, 8)}…{handle.slice(-4)}
    </span>
  );
}
