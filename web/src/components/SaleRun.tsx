import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { BidBox, Frame, Pose, View } from "../lib/bank";
import { between, smooth } from "../lib/ease";
import { MOTION_OK } from "../lib/motion";
import { BIDS, HANDLES, PRICE, YOURS, money, plateCode } from "../lib/sale";
import { useBank } from "../lib/useBank";
import { BnbSymbol } from "./Logos";

const STEPS = [
  {
    until: 0.33,
    title: "Bids are sealed on the buyer's computer",
    text: "The browser encrypts each amount with Zama before it is sent. BNB Chain receives a code, never a number",
  },
  {
    until: 0.57,
    title: "BlindRFQ compares them locked",
    text: "The contract checks each new bid against the best so far. The answer is encrypted too, so even the contract can't tell who is ahead",
  },
  {
    until: 0.8,
    title: "One door opens, for the seller",
    text: "After bidding closes, the seller's key reads the best price and who bid it. The other three bids stay sealed for good",
  },
  {
    until: Infinity,
    title: "Tokens change hands, still sealed",
    text: "Buyer B gets the block and the others get their money back, all on encrypted balances. Only a withdrawal shows an amount",
  },
];

/** What the chain logs, and how far into the scene each line appears. */
const LOG = [
  { event: "RequestCreated", shows: "0x0e0f…a8e6", at: 0.02 },
  { event: "QuoteSubmitted by A", shows: "0xe169…d02b", at: 0.12 },
  { event: "QuoteSubmitted by B", shows: "0x27dc…8e66", at: 0.17 },
  { event: "QuoteSubmitted by C", shows: "0xb3b5…7f7f", at: 0.22 },
  { event: "QuoteSubmitted by D", shows: "0x514c…1901", at: 0.27 },
  { event: "RequestSettled", shows: "0xe4e2…3004", at: 0.58 },
  { event: "Winner", shows: "not recorded", at: 0.64 },
  { event: "Price", shows: "not recorded", at: 0.68 },
  { event: "Losing bids", shows: "not recorded", at: 0.72 },
  { event: "WithdrawalRequested", shows: "100,000 tUSD", at: 0.93 },
];

/** Which two boxes the contract compares, and until when. */
const COMPARISONS = [
  { from: 0.34, until: 0.41, boxes: [0, 1], text: "B against A: answer sealed" },
  { from: 0.41, until: 0.485, boxes: [1, 2], text: "C against the best: answer sealed" },
  { from: 0.485, until: 0.56, boxes: [1, 3], text: "D against the best: answer sealed" },
];

/** Camera stops along the scene: progress, yaw, pitch, focus x, y, z, zoom. */
const CAMERA = [
  [0, -0.42, 0.2, 0, 1.75, 0.3, 0.82],
  [0.3, -0.14, 0.13, 0, 1.66, 0.3, 0.88],
  [0.56, 0.16, 0.1, 0, 1.62, 0.3, 0.92],
  [0.7, -0.12, 0.13, 0.34, 1.66, 0.3, 0.8],
  [0.84, -0.12, 0.13, 0.34, 1.66, 0.3, 0.8],
  [1, -0.3, 0.17, 0, 1.6, 0.3, 0.82],
] as const;
/** The moment shown when motion is reduced: the seller's door is open. */
const STILL = 0.75;

function cameraAt(progress: number): Pose {
  const next = Math.max(1, CAMERA.findIndex(([at]) => at >= progress));
  const from = CAMERA[next - 1] ?? CAMERA[0];
  const to = CAMERA[next] ?? CAMERA[0];
  const t = smooth(between(progress, from[0], to[0]));
  const [, yaw, pitch, x, y, z, zoom] = from.map((value, index) => value + ((to[index] ?? value) - value) * t);
  return { yaw: yaw ?? 0, pitch: pitch ?? 0, focus: [x ?? 0, y ?? 0, z ?? 0], zoom: zoom ?? 1 };
}

function plateAt(progress: number, buyer: number) {
  if (progress > 0.88) return buyer === YOURS ? "block" : "refund";
  return progress > 0.1 + buyer * 0.05 ? plateCode(buyer) : "empty";
}

function dress(box: BidBox, buyer: number, progress: number) {
  const wins = buyer === YOURS;
  const sent = between(progress, buyer * 0.05, 0.15 + buyer * 0.05);
  box.plate.write(plateAt(progress, buyer));
  // The amount turns into a code before the slip leaves the buyer's hand.
  box.paper.write(sent < 0.3 ? money(BIDS[buyer] ?? 0) : (HANDLES[buyer] ?? ""), sent >= 0.3);
  box.dropped = buyer === 0 ? Math.max(sent, 0.002) : sent;
  box.wins = wins;
  box.open = wins ? Math.min(between(progress, 0.6, 0.69), 1 - between(progress, 0.8, 0.88)) : 0;
  if (box.open > 0) box.slip.write(money(PRICE), "Best bid", true);

  const pair = COMPARISONS.find(({ from, until }) => progress >= from && progress < until);
  const compared = pair?.boxes.includes(buyer) && (wins || between(progress, pair.from, pair.until) < 0.55);
  box.lampWins = wins && progress > 0.62;
  box.lamp = box.lampWins ? 1.3 : progress > 0.88 ? 3 : compared ? 3.4 : 0;
}

export function SaleRun({ paused }: { paused: boolean }) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const steps = useRef<HTMLOListElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const progress = useRef(STILL);
  const [step, setStep] = useState(0);
  const [logged, setLogged] = useState(LOG.length);
  const [comparison, setComparison] = useState(0);

  function measure(width: number, height: number): Frame {
    const rect = [0, 0, width, height] as const;
    if (innerWidth < 640 || !frame.current || !title.current || !steps.current || !feed.current)
      return { rect, spot: [width / 2, innerHeight * 0.36, width * 0.8, innerHeight * 0.3] };
    const box = frame.current.getBoundingClientRect();
    const left = steps.current.getBoundingClientRect().right;
    const right = feed.current.getBoundingClientRect().left;
    const top = title.current.getBoundingClientRect().bottom - box.top + 10;
    const bottom = height - 24;
    return { rect, spot: [(left + right) / 2 - box.left, (top + bottom) / 2, right - left - 26, bottom - top] };
  }

  const view = (): View => ({
    light: 0.8,
    pose: cameraAt(STILL),
    frame: measure,
    apply(boxes) {
      Object.assign(this.pose, cameraAt(progress.current));
      boxes.forEach((box, buyer) => dress(box, buyer, progress.current));
    },
  });
  const { canvas, bank, state } = useBank(() => ({ views: [view()] }), paused);

  useGSAP(
    () => {
      function show(now: number) {
        progress.current = now;
        setStep(STEPS.findIndex(({ until }) => now < until));
        setLogged(LOG.filter(({ at }) => now >= at).length);
        setComparison(Math.max(0, COMPARISONS.findIndex(({ until }) => now < until)));
        bank.current?.poke();
      }
      gsap.matchMedia().add(MOTION_OK, () => {
        show(0);
        ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (self) => show(self.progress) });
        return () => show(STILL);
      });
    },
    { scope: root },
  );

  return (
    <section className={state === "off" ? "run no-3d" : "run"} id="run" ref={root} aria-labelledby="run-title">
      <div className="run-screen" ref={frame}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="shade" aria-hidden="true" />
        <div className="wrap run-grid">
          <h2 id="run-title" ref={title}>
            How a sale runs while the bids stay locked
          </h2>
          <ol className="steps" ref={steps}>
            {STEPS.map(({ title: name, text }, index) => (
              <li key={name} className={index === step ? "on" : undefined}>
                <h3>{name}</h3>
                <p>
                  {text}
                  {index === 1 && <span className="comparison">{COMPARISONS[comparison]?.text}</span>}
                </p>
              </li>
            ))}
          </ol>
          <div className="feed" ref={feed} data-spot>
            <p className="feed-head">
              <BnbSymbol />
              What BNB Chain logs
            </p>
            <ul>
              {LOG.map(({ event, shows }, index) => (
                <li key={event} className={index < logged ? "on" : undefined}>
                  <span>{event}</span>
                  <code>{shows}</code>
                </li>
              ))}
            </ul>
            <p>{logged < LOG.length ? "Amounts shown so far: none" : "Amounts shown: only this withdrawal"}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
