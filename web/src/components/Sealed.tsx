import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useDecryptValues, useGrantPermit, useHasPermit } from "@zama-fhe/react-sdk";
import { LockKey } from "@phosphor-icons/react";
import type { Hex } from "viem";
import { deployment } from "../lib/deployment";
import { fromUnits } from "../lib/amount";
import { explain } from "../lib/explain";
import { Slow } from "./Slow";

gsap.registerPlugin(useGSAP);

const ZERO_HANDLE = `0x${"0".repeat(64)}`;

interface Props {
  handle: Hex | undefined;
  /** How to print the clear value. Defaults to a token amount. */
  format?: (value: bigint | boolean) => string;
  /** Marks the winning bid in vermilion. A zero or a "no" stays plain. */
  wins?: boolean;
}

/**
 * An encrypted value, shown as a locked strip until the connected wallet opens it.
 */
export function Sealed({ handle, format, wins = false }: Props) {
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLSpanElement>(null);
  const contracts = deployment ? [deployment.desk] : [];
  const permit = useHasPermit({ contractAddresses: contracts });
  const grant = useGrantPermit();
  const readable = handle !== undefined && handle !== ZERO_HANDLE;
  const values = useDecryptValues(
    readable && deployment ? [{ encryptedValue: handle, contractAddress: deployment.desk }] : [],
    { enabled: open && permit.data === true },
  );
  const clear = readable ? values.data?.[handle] : undefined;

  useGSAP(
    () => {
      if (clear === undefined || !bar.current) return;
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(bar.current, { clipPath: "inset(0 100% 0 0)", duration: 0.45, ease: "power2.out" });
      });
    },
    { dependencies: [clear] },
  );

  if (!readable) return <span className="muted">none yet</span>;
  if (clear !== undefined && typeof clear !== "string") {
    const value = typeof clear === "boolean" ? clear : BigInt(clear);
    return (
      <span ref={bar} className={wins && value ? "clear hit" : "clear"}>
        {format ? format(value) : fromUnits(BigInt(value))}
      </span>
    );
  }

  function unseal() {
    setOpen(true);
    if (permit.data === false) grant.mutate(contracts);
  }

  const error = grant.error ?? values.error;
  const pending = open && !error;
  return (
    <span className="sealed">
      <span className="cover">
        <LockKey weight="fill" aria-hidden="true" />
        Locked
      </span>
      <button type="button" className="link" onClick={unseal} disabled={pending}>
        {pending ? "Opening" : error ? "Retry" : "Read"}
      </button>
      {pending && <Slow />}
      {error && <span className="failed">{explain(error)}</span>}
    </span>
  );
}
