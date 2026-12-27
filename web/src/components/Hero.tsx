import { useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CaretDown } from "@phosphor-icons/react";
import { MOTION_OK, prefersStill } from "../lib/motion";
import { BLOCK, BUYERS, CODES, FLOOR, PRICE, YOURS, decide, inRows, money, opens, type Outcome, type Terms } from "../lib/sale";
import { AmountSlider } from "./AmountSlider";
import { BoxView, PAPER_DROP, type Card } from "./BoxView";
import { Choice } from "./Choice";
import { BnbSymbol, ZamaLogo } from "./Logos";
import { Say } from "./Say";

/** Large, so it loads when a visitor turns to the bidding side, not with the page. */
const loadSealing = () => import("../lib/sealBid");

const SIZES = [100, 500, 1000];
const SIDES = [
  { value: "seller", label: "I'm selling" },
  { value: "buyer", label: "I'm bidding" },
] as const;
/** Slider limits for the 500 block. Other sizes scale with them. */
const RANGE = { min: 290_000, max: 310_000, step: 200 };

type Phase = "result" | "open" | "sealing" | "failed" | "collecting" | "comparing";

interface Telling {
  title: string;
  why: string;
}

const STEPS: Record<Exclude<Phase, "result">, Telling> = {
  open: { title: "Your bid is not sealed yet", why: "Three other buyers have sent theirs. Set your total, then seal it." },
  sealing: { title: "Encrypting your bid", why: "Your browser fetches Zama's public key first, so this can take 30 seconds." },
  failed: { title: "Zama did not answer", why: "Your bid has not left this page. Try again in a moment." },
  collecting: { title: "Collecting four bids", why: "Each buyer sends an encrypted amount." },
  comparing: { title: "Comparing locked bids", why: "The contract keeps the higher one each time and never sees a number." },
};

function result({ role, mine }: Terms, { bids, winner, sold }: Outcome): Telling {
  if (role === "seller") {
    return sold
      ? { title: `Sold for ${money(bids[winner] ?? 0)} tUSD`, why: `Buyer ${BUYERS[winner]} bid the most and gets the block.` }
      : { title: "No sale, you keep the block", why: "Nobody reached your lowest total. You are not told how close they came." };
  }
  return sold && winner === YOURS
    ? { title: "You won the block", why: `You pay ${money(mine)} tUSD. Only you and the seller can read that.` }
    : { title: "Not yours this time", why: `Your ${money(mine)} tUSD comes back. You are not told who won or for how much.` };
}

/** The lines under the seller's or buyer's own cabinet. */
function readable(terms: Terms, outcome: Outcome, done: boolean): Telling {
  if (!done) return { title: "Four locked doors", why: "Nobody can read a bid while the sale runs." };
  if (terms.role === "buyer") return { title: "Your own bid", why: "The other three stay locked." };
  return outcome.sold
    ? { title: "The best bid", why: "The other three stay locked, even for you." }
    : { title: "No door opens", why: "You learn no price and no buyer." };
}

/** What stands in box B once the sale is over. */
function cardFor({ role }: Terms, outcome: Outcome): Card | undefined {
  if (!opens(YOURS, role, outcome)) return undefined;
  const wins = outcome.sold && outcome.winner === YOURS;
  return { tone: wins ? "red" : "white", title: role === "buyer" ? "Your bid" : "Best bid", amount: money(outcome.bids[YOURS] ?? 0) };
}

export function Hero() {
  const [terms, setTerms] = useState<Terms>({ role: "seller", size: BLOCK, floor: FLOOR, mine: PRICE });
  const [phase, setPhase] = useState<Phase>("result");
  const [sealed, setSealed] = useState<string>();
  const root = useRef<HTMLElement>(null);
  const show = useRef<gsap.core.Timeline>(null);
  /** Changes with every edit, so an answer for an older bid is dropped. */
  const turn = useRef(0);

  const outcome = decide(terms);
  const selling = terms.role === "seller";
  const done = phase === "result";
  const busy = phase === "sealing" || phase === "collecting" || phase === "comparing";
  const told = done ? result(terms, outcome) : STEPS[phase];
  const mineToRead = readable(terms, outcome, done);
  const scale = terms.size / BLOCK;
  const won = done && outcome.sold && (selling || outcome.winner === YOURS);

  const locked = BUYERS.map((_, buyer) => [!selling && buyer === YOURS ? "yours" : "locked"]);
  const codes = BUYERS.map((_, buyer) => {
    if (selling || buyer !== YOURS) return inRows(CODES[buyer] ?? "");
    return sealed ? inRows(sealed) : ["no bid"];
  });

  const { contextSafe } = useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".pitch > *", { opacity: 0, y: 20, duration: 0.55, stagger: 0.09, ease: "power2.out" });
        gsap.from(".ticket", { opacity: 0, y: 26, duration: 0.55, delay: 0.16, ease: "power2.out" });
      });
      return () => show.current?.kill();
    },
    { scope: root },
  );

  function stop() {
    turn.current += 1;
    show.current?.revert();
    show.current = null;
  }

  function change(next: Partial<Terms>) {
    stop();
    const now = { ...terms, ...next };
    setTerms(now);
    setSealed(undefined);
    setPhase(now.role === "seller" ? "result" : "open");
    if (now.role === "buyer") void loadSealing();
  }

  /** Four bids drop in, the contract compares them two at a time, then the result shows. */
  function play() {
    if (prefersStill()) {
      setPhase("result");
      return;
    }
    contextSafe(() => {
      setPhase("collecting");
      const timeline = gsap.timeline({ onComplete: () => setPhase("result") });
      for (const buyer of BUYERS.keys()) {
        const at = 0.6 + buyer * 0.26;
        timeline.set(`.bid-${buyer}`, { opacity: 1 }, at).fromTo(`.bid-${buyer}`, { y: 0 }, { y: PAPER_DROP, duration: 0.62, ease: "power2.in" }, at);
      }
      timeline.call(setPhase, ["comparing"], 2.1);
      let best = 0;
      for (let buyer = 1; buyer < BUYERS.length; buyer++) {
        const at = 1.6 + buyer * 0.55;
        const pair = [`.lamp-${best}`, `.lamp-${buyer}`];
        const before = best;
        if ((outcome.bids[buyer] ?? 0) > (outcome.bids[best] ?? 0)) best = buyer;
        timeline.to(pair, { opacity: 1, duration: 0.14 }, at).to(`.lamp-${best === buyer ? before : buyer}`, { opacity: 0, duration: 0.18 }, at + 0.34);
      }
      timeline.to(".lamp", { opacity: 0, duration: 0.25 }, 3.8);
      show.current = timeline;
    })();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    stop();
    const asked = turn.current;
    setSealed(undefined);
    setPhase("sealing");
    void loadSealing()
      .then(({ sealBid }) => sealBid(terms.mine))
      .then(
        (code) => {
          if (asked !== turn.current) return;
          setSealed(code);
          play();
        },
        (error: unknown) => {
          console.error(error);
          if (asked === turn.current) setPhase("failed");
        },
      );
  }

  return (
    <section className="hero" ref={root} aria-labelledby="hero-title">
      <svg className="defs" aria-hidden="true">
        <linearGradient id="paper" x2="0" y2="1">
          <stop offset="0" stopColor="#dcdcda" />
          <stop offset="1" stopColor="#a9a9a8" />
        </linearGradient>
        <radialGradient id="lamp">
          <stop offset="0" stopColor="#ffd9c9" />
          <stop offset=".12" stopColor="#ff4a1f" />
          <stop offset=".3" stopColor="#ff4a1f" stopOpacity=".42" />
          <stop offset="1" stopColor="#ff4a1f" stopOpacity="0" />
        </radialGradient>
        <clipPath id="above-slot">
          <rect x="0" y="-60" width="104" height="65" />
        </clipPath>
      </svg>
      <div className="wrap hero-grid">
        <div className="pitch">
          <h1 id="hero-title">
            Sell a token block <br />
            without showing the price
          </h1>
          <p>
            For companies and early holders selling a large amount of one token at once. The buyers you invite send sealed bids, and a contract on
            BNB Chain picks the highest one without reading any of them.
          </p>
          <div className="start">
            <a className="btn white" href="/app#sell">
              Sell a block
            </a>
            <a className="btn dark" href="/app#bid">
              Bid on a block
            </a>
            <span>Needs a browser wallet. Free test tokens, no real money</span>
          </div>
        </div>

        <form className="ticket" aria-label="Example sale" onSubmit={submit}>
          <h2>Try an example</h2>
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
          <div className={won ? "result win" : "result"} role="status">
            <strong>
              <Say>{told.title}</Say>
            </strong>
            <p>
              <Say>{told.why}</Say>
            </p>
          </div>
          {!selling && !done && (
            <button className="btn dark wide" type="submit" disabled={busy}>
              {busy ? "Sealing" : phase === "failed" ? "Try again" : "Seal my bid"}
            </button>
          )}
          <p className="ticket-note">
            {selling ? (
              "Test tokens, with bids of a real testnet sale"
            ) : (
              <>
                Encrypted here with <ZamaLogo />, not sent
              </>
            )}
          </p>
        </form>

        <div className="views">
          <BoxView
            side="you"
            alt={`Four steel boxes with a slot in each door. ${mineToRead.title}. ${mineToRead.why}`}
            plates={locked}
            card={done ? cardFor(terms, outcome) : undefined}
          >
            <h2>{selling ? "You, the seller, see" : "You, buyer B, see"}</h2>
            <p>
              <strong>
                <Say>{mineToRead.title}</Say>
              </strong>
              <Say>{mineToRead.why}</Say>
            </p>
          </BoxView>
          <BoxView side="chain" alt="The same four boxes, all closed. Each name plate shows a code instead of a bid" plates={codes}>
            <h2>
              <BnbSymbol />
              BNB Chain sees
            </h2>
            <p>
              <strong>{selling || sealed ? "Four codes" : "Three codes"}</strong>
              No price, no winner, no result.
            </p>
          </BoxView>
        </div>
      </div>
    </section>
  );
}
