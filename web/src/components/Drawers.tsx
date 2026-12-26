import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useInView } from "motion/react";
import { MOTION_OK } from "../lib/motion";
import { BIDS, BLOCK, BUYERS, FLOOR, PRICE, YOURS, money } from "../lib/sale";
import { Choice } from "./Choice";
import { Say } from "./Say";

type Reader = "seller" | "winner" | "loser" | "outsider";
type Moment = "open" | "settled";

const READERS = [
  { value: "seller", label: "Seller" },
  { value: "winner", label: "Buyer B, won" },
  { value: "loser", label: "Buyer A, lost" },
  { value: "outsider", label: "Anyone else" },
] as const;
const MOMENTS = [
  { value: "open", label: "Bidding open" },
  { value: "settled", label: "Sale settled" },
] as const;

interface Drawer {
  name: string;
  value: string;
  note: string;
  /** From which moment each reader's key opens it. A missing reader never can. */
  keys: Partial<Record<Reader, Moment>>;
  /** Holds the winning bid, shown in vermilion once the sale is settled. */
  wins?: boolean;
  /** What a buyer reads instead: only whether they won. */
  told?: Partial<Record<Reader, { value: string; note: string; wins?: boolean }>>;
}

const DRAWERS: readonly Drawer[] = [
  { name: "Block size", value: `${BLOCK} tBNBx`, note: "The amount for sale", keys: { seller: "open", winner: "open", loser: "open" } },
  { name: "Lowest price", value: money(FLOOR), note: "Below this, no sale", keys: { seller: "open" } },
  { name: "Sale price", value: money(PRICE), note: "What the seller gets", keys: { seller: "settled" }, wins: true },
  {
    name: "Winner",
    value: `Buyer ${BUYERS[YOURS]}`,
    note: "Gets the block",
    keys: { seller: "settled", winner: "settled", loser: "settled" },
    wins: true,
    told: {
      winner: { value: "You won", note: "The block is yours", wins: true },
      loser: { value: "Not you", note: "Who won stays sealed" },
    },
  },
  ...BUYERS.map((letter, buyer): Drawer => ({
    name: `Bid ${letter}`,
    value: money(BIDS[buyer] ?? 0),
    note: "Your own bid",
    keys: buyer === YOURS ? { winner: "open" } : buyer === 0 ? { loser: "open" } : {},
    wins: buyer === YOURS,
  })),
];

function summary(reader: Reader, moment: Moment): string {
  if (reader === "outsider") return "Everyone else holds no key. Block explorers, bots and rival traders see eight closed drawers";
  if (moment === "open")
    return reader === "seller"
      ? "While bidding is open, the seller sees only the terms of the sale and never an amount bid"
      : "An invited buyer reads the block size and their own bid, nothing about the others";
  if (reader === "seller") return "The seller reads the price and the winner, and can never open a losing bid";
  return reader === "winner"
    ? "Buyer B learns that the bid won. The lowest price the seller set stays closed"
    : "A losing buyer learns only that they lost, and gets the money back";
}

export function Drawers() {
  const [reader, setReader] = useState<Reader>("seller");
  const [moment, setMoment] = useState<Moment>("settled");
  const cabinet = useRef<HTMLUListElement>(null);
  const seen = useInView(cabinet, { once: true, amount: 0.35 });

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.fromTo(
        cabinet.current,
        { rotationX: 14, y: 60, transformPerspective: 1300, transformOrigin: "50% 100%" },
        { rotationX: 0, y: 0, ease: "none", scrollTrigger: { trigger: cabinet.current, start: "top bottom", end: "top 45%", scrub: true } },
      );
    });
  });

  return (
    <section className="keys" id="keys" aria-labelledby="keys-title">
      <div className="wrap">
        <h2 id="keys-title">Each person's key opens different drawers</h2>
        <p className="sub" role="status">
          <Say>{summary(reader, moment)}</Say>
        </p>
        <div className="cabinet-bar">
          <Choice label="Who is reading" options={READERS} value={reader} onChange={setReader} />
          <Choice label="Moment of the sale" options={MOMENTS} value={moment} onChange={setMoment} />
        </div>
        <ul className="cabinet" ref={cabinet}>
          {DRAWERS.map((drawer, index) => {
            const from = drawer.keys[reader];
            const allowed = from === "open" || (from === "settled" && moment === "settled");
            const slip = drawer.told?.[reader] ?? drawer;
            return (
              <li key={drawer.name} className={allowed && seen ? "drawer is-open" : "drawer"} style={{ "--delay": `${index * 35}ms` }}>
                <div className={slip.wins && moment === "settled" ? "slip hit" : "slip"} aria-hidden={!allowed}>
                  <b>{slip.value}</b>
                  <span>{slip.note}</span>
                </div>
                <div className="front">
                  <span className="plate">{drawer.name}</span>
                  <small>{allowed && seen ? "open" : "locked"}</small>
                  <i aria-hidden="true" />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
