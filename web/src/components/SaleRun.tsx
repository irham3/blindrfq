import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "../lib/motion";
import { BIDS, BUYERS, CODES, PRICE, YOURS, inRows, money } from "../lib/sale";
import { BoxView, PAPER_DROP } from "./BoxView";
import { BnbSymbol, ZamaLogo } from "./Logos";
import { Say } from "./Say";

/** One stage of the sale. `until` is how far into the scroll it lasts, from 0 to 1. */
const STEPS = [
  {
    until: 0.32,
    title: "Bids are sealed on the buyer's computer",
    text: "The browser encrypts the amount before it is sent, so the contract receives a code.",
    chain: "One code for each bid",
  },
  {
    until: 0.58,
    title: "The contract compares them locked",
    text: "It keeps the higher of two bids each time. The answer is encrypted too.",
    chain: "Still only codes",
  },
  {
    until: 0.8,
    title: "One door opens, for the seller",
    text: "After bidding closes, the seller's key reads the best bid and who sent it.",
    chain: "That the sale is over",
  },
  {
    until: Infinity,
    title: "Tokens change hands",
    text: "Buyer B gets the block and the others get their money back, on encrypted balances.",
    chain: "Nothing, until someone withdraws",
  },
] as const;
const OPENED = 2;
/** When each paper starts to fall, how long it takes, and when its amount turns into a code. */
const paperAt = (buyer: number) => 0.02 + buyer * 0.065;
const FALL = 0.09;
const ENCRYPT = 0.03;
/** The contract checks each new bid against the best so far. B is best from the first check on. */
const CHECKS = [
  { at: 0.35, best: 0, rival: 1 },
  { at: 0.425, best: 1, rival: 2 },
  { at: 0.5, best: 1, rival: 3 },
] as const;

const PAPERS = BUYERS.map((_, buyer) => ({ amount: money(BIDS[buyer] ?? 0), code: (CODES[buyer] ?? "").slice(0, 8) }));
const CARD = { tone: "red", title: "Best bid", amount: money(PRICE) } as const;

function plateOf(buyer: number, step: number, arrived: number): string[] {
  if (step > OPENED) return [buyer === YOURS ? "block" : "refund"];
  return buyer < arrived ? inRows(CODES[buyer] ?? "") : ["empty"];
}

function scene() {
  const timeline = gsap.timeline({ defaults: { ease: "none" } });
  for (const buyer of BUYERS.keys()) {
    const at = paperAt(buyer);
    timeline
      .set(`.bid-${buyer}`, { opacity: 1 }, at)
      .set(`.bid-${buyer} .paper-amount`, { opacity: 0 }, at + ENCRYPT)
      .set(`.bid-${buyer} .paper-code`, { opacity: 1 }, at + ENCRYPT)
      .fromTo(`.bid-${buyer}`, { y: 0 }, { y: PAPER_DROP, duration: FALL - ENCRYPT }, at + ENCRYPT);
  }
  for (const { at, best, rival } of CHECKS) {
    timeline.to([`.lamp-${best}`, `.lamp-${rival}`], { opacity: 1, duration: 0.012 }, at).to(`.lamp-${best === YOURS ? rival : best}`, { opacity: 0, duration: 0.012 }, at + 0.05);
  }
  return timeline.to(`.lamp-${YOURS}`, { opacity: 0, duration: 0.012 }, 0.57).set({}, {}, 1);
}

export function SaleRun() {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(OPENED);
  const [arrived, setArrived] = useState<number>(BUYERS.length);

  useGSAP(
    () => {
      function show(progress: number) {
        setStep(STEPS.findIndex(({ until }) => progress < until));
        setArrived(BUYERS.filter((_, buyer) => progress >= paperAt(buyer) + FALL).length);
      }
      gsap.matchMedia().add(MOTION_OK, () => {
        show(0);
        ScrollTrigger.create({
          animation: scene(),
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => show(self.progress),
        });
        return () => {
          setStep(OPENED);
          setArrived(BUYERS.length);
        };
      });
    },
    { scope: root },
  );

  return (
    <section className="run" id="run" ref={root} aria-labelledby="run-title">
      <div className="run-screen">
        <div className="wrap run-grid">
          <h2 id="run-title">How a sale runs while the bids stay locked</h2>
          <ol className="steps">
            {STEPS.map(({ title, text }, index) => (
              <li key={title} className={index === step ? "on" : undefined}>
                <h3>{title}</h3>
                <p>{text}</p>
                {index === 0 && (
                  <p className="by">
                    Encrypted with <ZamaLogo />
                  </p>
                )}
              </li>
            ))}
          </ol>
          <div className="stage">
            <BoxView
              side="you"
              large
              alt="A steel cabinet with four bid boxes. Four bids go in as codes, then box B opens for the seller with the best bid, 301,200 tUSD"
              plates={BUYERS.map((_, buyer) => plateOf(buyer, step, arrived))}
              papers={PAPERS}
              card={step === OPENED ? CARD : undefined}
            />
            <p className="public">
              <span>
                <BnbSymbol />
                BNB Chain shows
              </span>
              <strong>
                <Say>{STEPS[step]?.chain ?? ""}</Say>
              </strong>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
