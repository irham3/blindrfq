import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { LockKey } from "@phosphor-icons/react";
import type { Hex } from "viem";
import { fromUnits } from "../lib/amount";
import { isEmpty, useReveal } from "../lib/useReveal";
import { Slow } from "./Slow";

gsap.registerPlugin(useGSAP);

interface Props {
  handle: Hex | undefined;
  /** Names the value for a screen reader, which hears several "Read" buttons in a row. */
  name: string;
  /** How to print the clear value. Defaults to a token amount. */
  format?: (value: bigint | boolean) => string;
  /** Marks the winning bid in vermilion. A zero or a "no" stays plain. */
  wins?: boolean;
}

/** An encrypted value, shown as a locked strip until the connected wallet opens it. */
export function Sealed({ handle, name, format, wins = false }: Props) {
  const bar = useRef<HTMLSpanElement>(null);
  const readable = handle !== undefined && !isEmpty(handle);
  const { values, pending, problem, show } = useReveal(readable ? [handle] : []);
  const clear = readable ? values?.[handle] : undefined;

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

  return (
    <span className="sealed">
      <span className="cover">
        <LockKey weight="fill" aria-hidden="true" />
        Locked
      </span>
      <button type="button" className="link" onClick={show} disabled={pending}>
        {pending ? "Opening" : problem ? "Try again" : "Read"}
        <span className="visually-hidden"> {name}</span>
      </button>
      {pending && <Slow />}
      {problem && !pending && (
        <span className="failed" role="alert">
          {problem}
        </span>
      )}
    </span>
  );
}
