import { lazy, Suspense, useRef, useState } from "react";
import { useInView } from "motion/react";
import { deployment } from "../lib/deployment";
import { invitedLot } from "../lib/invite";
import { PHOTOS } from "../lib/photo";
import { PICTURES } from "../lib/pictures";
import type { Role } from "../lib/sale";
import { Choice } from "./Choice";

const Desk = lazy(() => import("../Desk"));
const SIDES = [
  { value: "seller", label: "I want to sell" },
  { value: "buyer", label: "I want to bid" },
] as const;

/** The app itself. Wallet and encryption code is large, so it loads only when the visitor nears it. */
export function DeskSection() {
  const root = useRef<HTMLElement>(null);
  const near = useInView(root, { once: true, margin: "900px" });
  const [role, setRole] = useState<Role>(invitedLot() ? "buyer" : "seller");
  const opening = <p className="desk-note">Opening the desk. It needs JavaScript.</p>;

  return (
    <section className="desk" id="desk" ref={root} aria-labelledby="desk-title">
      <div className="wrap desk-top">
        <div>
          <h2 id="desk-title">Put a block up for sealed bids</h2>
          <p className="sub">
            Runs on BSC testnet with test tokens this page can mint. The button always names the next thing you need.
          </p>
          <Choice label="What you want to do" options={SIDES} value={role} onChange={setRole} />
        </div>
        <img src={PICTURES.chain} alt="" width={PHOTOS.chain.width} height={PHOTOS.chain.height} loading="lazy" />
      </div>
      <div className="wrap app">
        {!deployment && <p className="desk-note">The contracts are not on BSC testnet yet, so there is nothing to trade here.</p>}
        {deployment && (near ? <Suspense fallback={opening}><Desk deployment={deployment} role={role} /></Suspense> : opening)}
      </div>
    </section>
  );
}
