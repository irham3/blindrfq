import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import { MOTION_OK } from "../lib/motion";
import { RECORD, details, type Entry } from "../lib/record";
import { Choice } from "./Choice";
import { Say } from "./Say";

const CONTRACTS = [
  { value: "sealed", label: "With BlindRFQ" },
  { value: "open", label: "Ordinary contract" },
] as const;
/** Opens on the bid that won, which the public record does not say. */
const FIRST = RECORD.findIndex(({ event, from }) => event === "QuoteSubmitted" && from === "Buyer B");

function Inspector({ entry, open }: { entry: Entry; open: boolean }) {
  const from = entry.from.charAt(0).toLowerCase() + entry.from.slice(1);
  return (
    <>
      <h3>
        {entry.event}, {from}
      </h3>
      <p>{open ? entry.openMeaning : entry.meaning}</p>
      <dl>
        {details(entry, open).map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <a href={`https://testnet.bscscan.com/tx/${entry.hash}`}>View on BscScan</a>
    </>
  );
}

export function PublicRecord() {
  const [contract, setContract] = useState<"sealed" | "open">("sealed");
  const [picked, setPicked] = useState(FIRST);
  const rows = useRef<HTMLDivElement>(null);
  const open = contract === "open";
  const entry = RECORD[picked];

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
            <p>
              Every line the chain kept about lot 1, sold on BSC testnet on 26 December 2026. Switch to an ordinary
              contract to see what the same sale would have told everyone.
            </p>
          </div>
          <Choice label="Contract type" options={CONTRACTS} value={contract} onChange={setContract} light />
        </div>
        <div className={open ? "window open" : "window"}>
          <div className="log">
            <div className="log-head" aria-hidden="true">
              <span>Time, UTC</span>
              <span>Event</span>
              <span>From</span>
              <span>What it says</span>
            </div>
            <div ref={rows}>
              {RECORD.map((row, index) => (
                <button key={row.hash} type="button" className="entry" aria-pressed={index === picked} onClick={() => setPicked(index)}>
                  <time>{row.time}</time>
                  <b>{row.event}</b>
                  <span className="from">{row.from}</span>
                  <span className="says" style={{ "--delay": `${index * 18}ms` }}>
                    <span aria-hidden={open}>{row.sealed.startsWith("0x") ? <span className="cipher">{row.sealed}</span> : row.sealed}</span>
                    <span aria-hidden={!open} className={row.event === "RequestSettled" ? "price" : undefined}>
                      {row.open}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <aside className="inspect" aria-label="Selected event" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${contract} ${picked}`}
                className="detail"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.2 } }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
              >
                {entry && <Inspector entry={entry} open={open} />}
              </motion.div>
            </AnimatePresence>
            <div className="leak">
              <strong>
                <Say>{open ? "The whole trade is public" : "Six amounts stay encrypted"}</Say>
              </strong>
              <Say>
                {open
                  ? "500 tBNBx for sale, 298,000 at the least, four bids, sold to buyer B for 301,200."
                  : "Block size, lowest price and four bids. The log also leaves out the price and the winner."}
              </Say>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
