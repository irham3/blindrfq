import { useState, type PointerEvent } from "react";
import { clamp } from "../lib/ease";
import { PRICE, money } from "../lib/sale";
import { AmountSlider } from "./AmountSlider";
import { Say } from "./Say";

const LOWEST = 100_000;
const STEP = 100;
/** The scale in drawing units: where 100,000 sits, how long it is, and the full width. */
const START = 90;
const LENGTH = 830;
const WIDTH = 1100;
const at = (amount: number) => START + ((amount - LOWEST) / (PRICE - LOWEST)) * LENGTH;

const TICKS = Array.from({ length: Math.floor((PRICE - LOWEST) / 2500) + 1 }, (_, index) => LOWEST + index * 2500);
const LABELS = TICKS.filter((amount) => amount % 50_000 === 0);

function verdict(amount: number): { title: string; text: string } {
  const gap = PRICE - amount;
  const share = (gap / PRICE) * 100;
  if (gap === 0) return { title: "This is the price", text: "Everyone can now read what you sold for" };
  if (share <= 3) {
    const off = share < 0.1 ? "less than 0.1%" : `${share.toFixed(1)}%`;
    return { title: "Gives the price away", text: `Only ${money(gap)} tUSD from the real price, ${off} off. Take out less, later` };
  }
  if (share <= 15)
    return { title: "A strong hint", text: `${share.toFixed(1)}% below the price. Anyone guessing starts close. A smaller round amount says less` };
  return { title: "Hard to match to the price", text: `${share.toFixed(1)}% below the price. It shows you had at least this much, and little else` };
}

function Caliper({ amount, onDrag }: { amount: number; onDrag: (amount: number) => void }) {
  function drag(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const value = LOWEST + ((x - START) / LENGTH) * (PRICE - LOWEST);
    onDrag(clamp(Math.round(value / STEP) * STEP, LOWEST, PRICE));
  }
  return (
    <svg
      className="caliper"
      viewBox={`0 0 ${WIDTH} 300`}
      aria-hidden="true"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag(event);
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && drag(event)}
    >
      <defs>
        <linearGradient id="caliper-steel" x2="0" y2="1">
          <stop stopColor="#f4f5f6" />
          <stop offset=".18" stopColor="#c3c7cb" />
          <stop offset=".6" stopColor="#a4a8ad" />
          <stop offset="1" stopColor="#7b8086" />
        </linearGradient>
        <linearGradient id="caliper-jaw" x2="0" y2="1">
          <stop stopColor="#6b6f75" />
          <stop offset=".3" stopColor="#3c3f44" />
          <stop offset="1" stopColor="#1d1f22" />
        </linearGradient>
        <filter id="caliper-brush">
          <feTurbulence type="fractalNoise" baseFrequency=".004 .8" numOctaves="2" />
          <feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .8 0 0 0 -.3" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <rect x="12" y="96" width="1076" height="80" rx="8" fill="url(#caliper-steel)" />
      <path d="M20 96h1060v80H20z" filter="url(#caliper-brush)" opacity=".5" />
      {TICKS.map((tick) => {
        const long = tick % 50_000 === 0;
        return <path key={tick} d={`M${at(tick)} 172v${long ? -34 : tick % 10_000 === 0 ? -24 : -14}`} stroke="#17181a" strokeWidth={long ? 2.4 : 1.3} />;
      })}
      {LABELS.map((label) => (
        <text key={label} className={label % 100_000 ? "tick between" : "tick"} x={at(label)} y="128">
          {money(label)}
        </text>
      ))}
      <path d={`M${at(PRICE)} 58h146a10 10 0 0 1 10 10v128a10 10 0 0 1-10 10h-96c-14 40-30 66-50 78z`} fill="url(#caliper-steel)" stroke="#6d7177" />
      <text className="jaw-label" x={at(PRICE) + 16} y="112" fill="#24262a">
        Sale price
      </text>
      <text className="jaw-value" x={at(PRICE) + 16} y="140" fill="#17181a">
        {money(PRICE)}
      </text>
      <g className="jaw" style={{ "--at": `${at(amount)}px` }}>
        <path d="M0 58h-172a10 10 0 0 0-10 10v128a10 10 0 0 0 10 10h122c14 40 30 66 50 78z" fill="url(#caliper-jaw)" />
        <path d="M-172 59h171" stroke="#a9adb2" strokeWidth="1.5" />
        <text className="jaw-label" x="-16" y="112" textAnchor="end" fill="#d5d8db">
          Withdraw
        </text>
        <text className="jaw-value" x="-16" y="140" textAnchor="end" fill="#fff">
          {money(amount)}
        </text>
      </g>
    </svg>
  );
}

export function Limits() {
  const [amount, setAmount] = useState(300_000);
  const { title, text } = verdict(amount);
  return (
    <section className="limits" id="limits" aria-labelledby="limits-title">
      <div className="wrap">
        <h2 id="limits-title">Withdrawals are public, so don't take out the exact price</h2>
        <p className="sub">
          You sold for {money(PRICE)} tUSD and only you know it. Drag the caliper to an amount and see how much it gives
          away
        </p>
        <div className="bench">
          <Caliper amount={amount} onDrag={setAmount} />
          <label htmlFor="withdraw">
            Withdraw <output htmlFor="withdraw">{money(amount)}</output> tUSD
          </label>
          <AmountSlider id="withdraw" min={LOWEST} max={PRICE} step={STEP} value={amount} onChange={setAmount} />
          <div className="verdict" role="status">
            <strong>
              <Say>{title}</Say>
            </strong>
            <p>
              <Say>{text}</Say>
            </p>
          </div>
        </div>
        <dl className="facts">
          <div>
            <dt>Also public</dt>
            <dd>Who sells, who is invited, which two tokens, when bidding closes, and every deposit</dd>
          </div>
          <div>
            <dt>Up to four buyers</dt>
            <dd>You choose them for each sale. If two bids are equal, the earlier one wins</dd>
          </div>
          <div>
            <dt>Not Zama's own RFQ</dt>
            <dd>
              Zama runs a private beta on Ethereum with approved makers, and it hides the trade direction. BlindRFQ runs
              on BNB Chain and you invite the buyers, but the direction is public
            </dd>
          </div>
          <div>
            <dt>Prototype</dt>
            <dd>Test tokens on BSC testnet, and no security audit</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
