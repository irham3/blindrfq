import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "../lib/motion";
import { RECORD } from "../lib/record";
import { Choice } from "./Choice";
import { Say } from "./Say";

const CONTRACTS = [
  { value: "sealed", label: "With BlindRFQ" },
  { value: "open", label: "Ordinary contract" },
] as const;

/** What the chain kept about one real sale. Every line opens its transaction. */
export function PublicRecord() {
  const [contract, setContract] = useState<"sealed" | "open">("sealed");
  const rows = useRef<HTMLDivElement>(null);
  const open = contract === "open";

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".entry", { opacity: 0, x: -14, duration: 0.35, stagger: 0.035, scrollTrigger: { trigger: rows.current, start: "top 80%" } });
      });
    },
    { scope: rows },
  );

  return (
    <section className="record" id="record" aria-labelledby="record-title">
      <div className="wrap">
        <div className="head">
          <div>
            <h2 id="record-title">A real sale, as the public saw it</h2>
            <p role="status">
              <Say>{open ? "The whole trade is public." : "Nobody can tell the size, the bids, the price or the winner."}</Say>
            </p>
          </div>
          <Choice label="Contract type" options={CONTRACTS} value={contract} onChange={setContract} light />
        </div>
        <div className={open ? "window open" : "window"} ref={rows}>
          {RECORD.map((row, index) => (
            <a key={row.hash} className="entry" href={`https://testnet.bscscan.com/tx/${row.hash}`}>
              <time>{row.time}</time>
              <b>{row.event}</b>
              <span className="from">{row.from}</span>
              <span className="says" style={{ "--delay": `${index * 18}ms` }}>
                <span aria-hidden={open}>{row.sealed.startsWith("0x") ? <span className="cipher">{row.sealed}</span> : row.sealed}</span>
                <span aria-hidden={!open} className={row.event === "Sale closed" ? "price" : undefined}>
                  {row.open}
                </span>
              </span>
            </a>
          ))}
        </div>
        <p className="plain">
          Lot 1 on BSC testnet, 26 December 2026, UTC. <a href="/docs#lot-1">All its transactions</a>
        </p>
      </div>
    </section>
  );
}
