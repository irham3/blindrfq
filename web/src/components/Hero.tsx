import { useEffect, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CaretDown, Pause, Play } from "@phosphor-icons/react";
import type { BidBox, Frame, View } from "../lib/bank";
import { clamp } from "../lib/ease";
import { MOTION_OK, prefersStill } from "../lib/motion";
import { BLOCK, BUYERS, FLOOR, HANDLES, PRICE, YOURS, decide, money, opens, plateCode, type Outcome, type Terms } from "../lib/sale";
import { useBank } from "../lib/useBank";
import { AmountSlider } from "./AmountSlider";
import { Choice } from "./Choice";
import { FlatBoxes } from "./FlatBoxes";
import { BnbSymbol } from "./Logos";
import { Say } from "./Say";

const SIZES = [100, 500, 1000];
const SIDES = [
  { value: "seller", label: "I'm selling" },
  { value: "buyer", label: "I'm bidding" },
] as const;
/** Slider limits for the 500 block. Other sizes scale with them. */
const RANGE = { min: 290_000, max: 310_000, step: 200 };

interface Telling {
  title: string;
  why: string;
  you: string;
  chain: string;
}

const COLLECTING: Telling = {
  title: "Collecting four bids",
  why: "Each buyer sends an encrypted amount",
  you: "Four slips you can't read",
  chain: "Four codes, no amounts",
};
const COMPARING: Telling = {
  title: "Comparing locked bids",
  why: "The contract keeps the higher one each time and never sees a number",
  you: "Still locked",
  chain: "Encrypted work, no amounts",
};

function result({ role, mine }: Terms, { bids, winner, sold }: Outcome): Telling {
  const chain = "A sale closed. No price, no winner, no result";
  if (role === "seller") {
    const price = money(bids[winner] ?? 0);
    return sold
      ? {
          title: `Sold for ${price} tUSD`,
          why: `Buyer ${BUYERS[winner]} bid the most. The other three bids stay sealed, even for you`,
          you: `Buyer ${BUYERS[winner]} pays ${price} tUSD. Losing bids stay locked`,
          chain,
        }
      : {
          title: "No sale, you keep the block",
          why: "Nobody reached your lowest price. You are not told how close they came",
          you: "No door opens. You learn no price and no buyer",
          chain,
        };
  }
  return sold && winner === YOURS
    ? {
        title: "You won the block",
        why: `You pay ${money(mine)} tUSD. Only you and the seller can read that`,
        you: "Your own bid, and that it won. Other bids stay locked",
        chain,
      }
    : {
        title: "Not yours this time",
        why: `Your ${money(mine)} tUSD comes back. You are not told who won or for how much`,
        you: "Your own bid, and that it did not win",
        chain,
      };
}

/** What the 3D view reads on every frame, kept outside React. */
interface Live {
  terms: Terms;
  outcome: Outcome;
  running: boolean;
  doors: number[];
  papers: number[];
  lamps: number[];
}

function viewOf(side: "you" | "chain", live: () => Live, measure: (side: "you" | "chain") => Frame | undefined): View {
  const you = side === "you";
  function dress(box: BidBox, buyer: number) {
    const { terms, outcome, running, doors, papers, lamps } = live();
    const own = you && terms.role === "buyer" && buyer === YOURS;
    const door = you ? (doors[buyer] ?? 0) : 0;
    box.plate.write(you ? (own ? "yours" : "locked") : plateCode(buyer));
    box.paper.write(own ? money(terms.mine) : (HANDLES[buyer] ?? ""), !own);
    box.dropped = papers[buyer] ?? 0;
    box.open = door;
    box.wins = you && outcome.sold && buyer === outcome.winner;
    box.lampWins = box.wins && door > 0.5 && !running;
    box.lamp = box.lampWins ? 1.3 : (lamps[buyer] ?? 0);
    if (door > 0) box.slip.write(money(outcome.bids[buyer] ?? 0), terms.role === "buyer" ? "Your bid" : "Best bid", box.wins);
  }
  return {
    light: you ? 0.9 : 0.72,
    pose: { yaw: you ? -0.2 : -0.3, pitch: 0.17, focus: [0, 1.62, 0.4], zoom: 1 },
    frame: (width, height) => measure(side) ?? { rect: [0, 0, width, height], spot: [0, 0, 0, 0] },
    apply: (boxes) => boxes.forEach(dress),
  };
}

interface Props {
  paused: boolean;
  onPause: (paused: boolean) => void;
}

export function Hero({ paused, onPause }: Props) {
  const [terms, setTerms] = useState<Terms>({ role: "seller", size: BLOCK, floor: FLOOR, mine: PRICE });
  const [step, setStep] = useState<Telling>();
  const outcome = decide(terms);
  const told = step ?? result(terms, outcome);
  const selling = terms.role === "seller";
  const scale = terms.size / BLOCK;

  const root = useRef<HTMLElement>(null);
  const chainPane = useRef<HTMLDivElement>(null);
  const youSpot = useRef<HTMLDivElement>(null);
  const chainSpot = useRef<HTMLDivElement>(null);
  const show = useRef<gsap.core.Timeline>(null);
  const live = useRef<Live>({ terms, outcome, running: false, doors: [0, 0, 0, 0], papers: [0, 0, 0, 0], lamps: [0, 0, 0, 0] });

  function measure(side: "you" | "chain"): Frame | undefined {
    if (!root.current || !chainPane.current || !youSpot.current || !chainSpot.current) return;
    const hero = root.current.getBoundingClientRect();
    const pane = chainPane.current.getBoundingClientRect();
    const you = youSpot.current.getBoundingClientRect();
    const chain = chainSpot.current.getBoundingClientRect();
    const stacked = innerWidth < 640;
    const cut = pane.left - hero.left + (stacked ? 0 : parseFloat(getComputedStyle(chainPane.current).paddingLeft) / 2);
    const top = stacked ? pane.top - hero.top : 0;
    const spot = side === "you" ? you : chain;
    return {
      rect: side === "you" ? [0, top, cut - 1, hero.height - top] : [cut, top, hero.width - cut, hero.height - top],
      spot: [spot.left - hero.left + spot.width / 2, spot.top - hero.top + spot.height / 2, Math.min(you.width, chain.width), spot.height],
    };
  }

  function swingDoors(seconds: number) {
    const { terms: now, outcome: end, running, doors } = live.current;
    for (const buyer of BUYERS.keys()) {
      const goal = !running && opens(buyer, now.role, end) ? 1 : 0;
      const was = doors[buyer] ?? 0;
      doors[buyer] = prefersStill() ? goal : was + clamp(goal - was, -seconds * 1.7, seconds * 1.15);
    }
  }

  const { canvas, bank, state } = useBank(
    () => ({ views: [viewOf("you", () => live.current, measure), viewOf("chain", () => live.current, measure)], onFrame: swingDoors }),
    paused,
  );

  useEffect(() => {
    Object.assign(live.current, { terms, outcome });
    bank.current?.poke();
  }, [terms, outcome, bank]);

  function stop() {
    show.current?.kill();
    show.current = null;
    live.current.running = false;
    live.current.papers.fill(0);
    live.current.lamps.fill(0);
    setStep(undefined);
  }

  function change(next: Partial<Terms>) {
    stop();
    setTerms({ ...terms, ...next });
  }

  function run(event: FormEvent) {
    event.preventDefault();
    if (state !== "live") return;
    stop();
    const { papers, lamps } = live.current;
    live.current.running = true;
    setStep(COLLECTING);
    const timeline = gsap.timeline({ onUpdate: () => bank.current?.poke(), onComplete: stop });
    papers.forEach((_, buyer) => timeline.fromTo(papers, { [buyer]: 0.001 }, { [buyer]: 1, duration: 1.15, ease: "power1.inOut" }, 0.5 + buyer * 0.28));
    timeline.call(setStep, [COMPARING], 2.6);
    let best = 0;
    for (let buyer = 1; buyer < BUYERS.length; buyer++) {
      const at = 2.2 + buyer * 0.62;
      const before = best;
      if ((outcome.bids[buyer] ?? 0) > (outcome.bids[best] ?? 0)) best = buyer;
      const loser = best === buyer ? before : buyer;
      timeline.to(lamps, { [before]: 3, [buyer]: 3, duration: 0.16 }, at).to(lamps, { [loser]: 0, duration: 0.2 }, at + 0.38);
    }
    timeline.to(lamps, { 0: 0, 1: 0, 2: 0, 3: 0, duration: 0.3 }, 4.6);
    show.current = timeline;
  }

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".pitch > *", { opacity: 0, y: 20, duration: 0.55, stagger: 0.09, ease: "power2.out" });
        gsap.from(".ticket", { opacity: 0, y: 26, duration: 0.55, delay: 0.16, ease: "power2.out" });
      });
      return () => show.current?.kill();
    },
    { scope: root },
  );

  return (
    <section
      className={state === "off" ? "hero no-3d" : "hero"}
      ref={root}
      aria-labelledby="hero-title"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || paused || prefersStill()) return;
        bank.current?.point((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <div className="shade" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div className="pitch">
          <h1 id="hero-title">
            Sell a token block <br />
            without showing the price
          </h1>
          <p>
            Buyers send sealed bids. A contract on BNB Chain picks the highest one without reading any of them
            <span className="more">, so the price and the losing bids stay off the public record</span>
          </p>
        </div>

        <form className="ticket" aria-label="Example sale" onSubmit={run}>
          <Choice label="Your side of the sale" options={SIDES} value={terms.role} onChange={(role) => change({ role })} />
          <div className="ticket-row">
            <label htmlFor="block-size">Block for sale</label>
            <span className="figure">
              {selling ? (
                <span className="pick">
                  <select
                    id="block-size"
                    value={terms.size}
                    onChange={(event) => {
                      const size = Number(event.target.value);
                      const by = size / terms.size;
                      change({ size, floor: terms.floor * by, mine: terms.mine * by });
                    }}
                  >
                    {SIZES.map((size) => (
                      <option key={size} value={size}>
                        {money(size)}
                      </option>
                    ))}
                  </select>
                  <CaretDown weight="bold" aria-hidden="true" />
                </span>
              ) : (
                <output id="block-size">{money(terms.size)}</output>
              )}
              tBNBx
            </span>
          </div>
          <div className="ticket-row amount">
            <label htmlFor="amount">{selling ? "Lowest total I accept" : "My total bid"}</label>
            <span className="figure">
              <output htmlFor="amount">{money(selling ? terms.floor : terms.mine)}</output> tUSD
            </span>
            <AmountSlider
              id="amount"
              min={RANGE.min * scale}
              max={RANGE.max * scale}
              step={RANGE.step * scale}
              value={selling ? terms.floor : terms.mine}
              onChange={(value) => change(selling ? { floor: value } : { mine: value })}
            />
          </div>
          <div className={!step && outcome.sold && (selling || outcome.winner === YOURS) ? "result win" : "result"} role="status">
            <strong>
              <Say>{told.title}</Say>
            </strong>
            <p>
              <Say>{told.why}</Say>
            </p>
          </div>
          <button className="btn white wide run-sale" type="submit" disabled={step !== undefined || state !== "live"}>
            <Play weight="fill" aria-hidden="true" />
            {step ? "Running" : "Run this sale"}
          </button>
        </form>

        <div className="pane you">
          <h2>{selling ? "You, the seller, see" : "You, buyer B, see"}</h2>
          <div className="spot" ref={youSpot} data-spot>
            <FlatBoxes outcome={outcome} viewer={terms.role} />
          </div>
          <p>
            <Say>{told.you}</Say>
          </p>
        </div>
        <div className="pane chain" ref={chainPane}>
          <h2>
            <BnbSymbol />
            BNB Chain sees
          </h2>
          <div className="spot" ref={chainSpot} data-spot>
            <FlatBoxes outcome={outcome} viewer="chain" />
          </div>
          <p>
            <Say>{told.chain}</Say>
          </p>
        </div>
      </div>
      <button className="pause" type="button" onClick={() => onPause(!paused)}>
        {paused ? <Play weight="fill" aria-hidden="true" /> : <Pause weight="fill" aria-hidden="true" />}
        <span>{paused ? "Resume motion" : "Pause motion"}</span>
      </button>
    </section>
  );
}
