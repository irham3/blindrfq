import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Slider, ToggleGroup } from "radix-ui";
import { ArrowCounterClockwise, Eye, Minus, Plus, Storefront, TrayArrowDown, UserCircle } from "@phosphor-icons/react";
import type { TenderScene } from "../lib/tenderScene";
import still from "../assets/still.jpg";
import { Mark } from "./Mark";
import { BLOCK, FLOOR, BUYERS, YOURS, bidsWith, money, weigh, type Seat } from "../lib/tender";

type Stage = "bidding" | "dropping" | "sealed" | "weighing" | "settled";
const MIN = 290_000;
const MAX = 310_000;
const STEP = 200;

const SEATS = [
  { id: "outsider", label: "Outsiders", icon: Eye },
  { id: "seller", label: "The seller", icon: Storefront },
  { id: "buyer", label: "You, buyer B", icon: UserCircle },
] as const;

function readout(seat: Seat, settled: boolean, bid: number): { title: string; text: string } {
  const { winner, sold } = weigh(bidsWith(bid));
  if (seat === "outsider")
    return settled
      ? { title: "Sale closed, amounts hidden", text: "Outsiders can't read the price, the size, the winner, or even whether it sold" }
      : { title: "Four sealed bids", text: "Outsiders see who was invited and when bidding closes. They can't read any amount" };
  if (seat === "seller") {
    if (!settled) return { title: `Your minimum, ${money(FLOOR)}`, text: `You offered ${BLOCK}. You can't read the bids either` };
    return sold
      ? { title: `Sold for ${money(bidsWith(bid)[winner])} tUSD`, text: `Buyer ${BUYERS[winner]} won. You never see the three losing bids` }
      : { title: "No sale", text: "Nobody reached your minimum, so you keep the block. You don't learn how close they came" };
  }
  if (!settled) return { title: `Your bid, ${money(bid)}`, text: `You know the block is ${BLOCK}. You can't read the seller's minimum or the other bids` };
  return sold && winner === YOURS
    ? { title: "You won the block", text: `${BLOCK} is yours for ${money(bid)} tUSD. Only you and the seller can read that` }
    : { title: "Not yours this time", text: `Your ${money(bid)} tUSD came back. You don't learn who won or for how much` };
}

interface Props {
  bid: number;
  onBid: (bid: number) => void;
}

export function Hero({ bid, onBid }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<TenderScene>(null);
  const [stage, setStage] = useState<Stage>("bidding");
  const [seat, setSeat] = useState<Seat>("outsider");
  const [live, setLive] = useState(false);

  // The scene is heavy, so the page is readable first. Until it is ready, and without WebGL, a picture stands in.
  useEffect(() => {
    let left = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    async function open() {
      const { TenderScene: Scene } = await import("../lib/tenderScene");
      await document.fonts.load("800 40px 'Hepta Slab Variable'");
      if (left || !host.current) return;
      scene.current = new Scene(host.current, reduced);
      setLive(true);
    }
    open().catch(() => setLive(false));
    return () => {
      left = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  const change = (next: number) => {
    const value = Math.min(MAX, Math.max(MIN, next));
    onBid(value);
    scene.current?.setBid(value);
  };
  const run = (action: "drop" | "weigh", during: Stage, after: Stage) => {
    setStage(during);
    setSeat("outsider");
    scene.current?.show("outsider", "sealed", bid);
    if (scene.current) scene.current[action](() => setStage(after));
    else setStage(after);
  };
  const sit = (next: Seat) => {
    setSeat(next);
    scene.current?.show(next, stage === "settled" ? "settled" : "sealed", bid);
  };
  const again = () => {
    setStage("bidding");
    setSeat("outsider");
    scene.current?.reset(bid);
  };

  const seated = stage === "sealed" || stage === "settled";
  const view = readout(seat, stage === "settled", bid);

  return (
    <header className="hero" id="top">
      <div
        className="stage"
        ref={host}
        aria-hidden="true"
        style={live ? undefined : { backgroundImage: `url(${still})` }}
      />
      <nav className="topbar" aria-label="Main">
        <a className="brand" href="#top">
          <Mark />
          BlindRFQ
        </a>
        <a className="plain wide" href="#scale">
          How it picks a winner
        </a>
        <a className="plain wide" href="#keys">
          Who can read what
        </a>
        <a className="sign" href="#desk">
          Open the app
        </a>
      </nav>

      <div className="pitch">
        <h1>Sell a token block without showing the price</h1>
        <p className="lede">A token block is one large sale, like {BLOCK} at once.{" "}
          <span className="more">Invited buyers lock in their bids, a contract on BNB Chain picks the highest, and outsiders never see the price</span>
        </p>

        <div className="form-slip">
          <AnimatePresence mode="wait" initial={false}>
            {seated ? (
              <motion.div key="seats" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <p className="label" id="seat-label">
                  Who can see what
                </p>
                <ToggleGroup.Root
                  className="seats"
                  type="single"
                  value={seat}
                  aria-labelledby="seat-label"
                  onValueChange={(next) => next && sit(next as Seat)}
                >
                  {SEATS.map(({ id, label, icon: Icon }) => (
                    <ToggleGroup.Item key={id} value={id}>
                      <Icon weight="fill" aria-hidden="true" />
                      {label}
                    </ToggleGroup.Item>
                  ))}
                </ToggleGroup.Root>
                <div className="readout" role="status">
                  <strong>{view.title}</strong>
                  <span>{view.text}</span>
                </div>
                {stage === "sealed" ? (
                  <button className="stamp" onClick={() => run("weigh", "weighing", "settled")}>
                    Pick the winner
                  </button>
                ) : (
                  <button className="stamp quiet" onClick={again}>
                    <ArrowCounterClockwise weight="bold" aria-hidden="true" />
                    Bid again
                  </button>
                )}
              </motion.div>
            ) : (
              <motion.div key="bid" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <p className="label" id="bid-label">
                  Try it as buyer B. Your total bid for {BLOCK}
                </p>
                <div className="bid-amount">
                  <button aria-label="Bid less" disabled={stage !== "bidding"} onClick={() => change(bid - STEP)}>
                    <Minus weight="bold" />
                  </button>
                  <output>
                    {money(bid)} <small>tUSD</small>
                  </output>
                  <button aria-label="Bid more" disabled={stage !== "bidding"} onClick={() => change(bid + STEP)}>
                    <Plus weight="bold" />
                  </button>
                </div>
                <Slider.Root className="ruler" min={MIN} max={MAX} step={STEP} value={[bid]} disabled={stage !== "bidding"} onValueChange={([next]) => change(next)}>
                  <Slider.Track>
                    <Slider.Range />
                  </Slider.Track>
                  <Slider.Thumb aria-labelledby="bid-label" aria-valuetext={`${money(bid)} tUSD`} />
                </Slider.Root>
                <button className="stamp" disabled={stage !== "bidding"} onClick={() => run("drop", "dropping", "sealed")}>
                  <TrayArrowDown weight="bold" aria-hidden="true" />
                  {stage === "weighing" ? "Comparing locked bids" : stage === "dropping" ? "Locking your bid" : "Lock in my bid"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="fine">Example with test tokens. Highest bid wins</p>
        </div>
      </div>
    </header>
  );
}
