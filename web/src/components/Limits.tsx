import { useState, type PointerEvent } from "react";
import rule from "../assets/box/rule.webp";
import slider from "../assets/box/slider.webp";
import { PRICE, money } from "../lib/sale";
import { AmountSlider } from "./AmountSlider";
import { Say } from "./Say";

const LOWEST = 100_000;
const STEP = 100;
/** The scale in drawing units: where 100,000 sits, how long it is, and the full width. */
const START = 90;
const LENGTH = 830;
const WIDTH = 1100;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const at = (amount: number) => START + ((amount - LOWEST) / (PRICE - LOWEST)) * LENGTH;

const TICKS = Array.from({ length: Math.floor((PRICE - LOWEST) / 2500) + 1 }, (_, index) => LOWEST + index * 2500);
/** The fixed jaw covers the scale just below the price. */
const LABELS = TICKS.filter((amount) => amount % 50_000 === 0 && at(amount) < START + LENGTH - 60);

function verdict(amount: number): { title: string; text: string } {
  const gap = PRICE - amount;
  const share = (gap / PRICE) * 100;
  if (gap === 0) return { title: "This is the price", text: "Everyone can now read what you sold for." };
  if (share <= 3) {
    const off = share < 0.1 ? "less than 0.1%" : `${share.toFixed(1)}%`;
    return { title: "Gives the price away", text: `Only ${money(gap)} tUSD from the real price, ${off} off. Take out less, later.` };
  }
  if (share <= 15)
    return { title: "A strong hint", text: `${share.toFixed(1)}% below the price. Anyone guessing starts close. A smaller round amount says less.` };
  return { title: "Hard to match to the price", text: `${share.toFixed(1)}% below the price. It shows you had at least this much, and little else.` };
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
      <image className="metal" href={rule} width={WIDTH} height="300" />
      {TICKS.map((tick) => {
        const long = tick % 50_000 === 0;
        return <path key={tick} d={`M${at(tick)} 172v${long ? -34 : tick % 10_000 === 0 ? -24 : -14}`} stroke="#17181a" strokeWidth={long ? 2.4 : 1.3} />;
      })}
      {LABELS.map((label) => (
        <text key={label} className={label % 100_000 ? "tick between" : "tick"} x={at(label)} y="128">
          {money(label)}
        </text>
      ))}
      <text className="jaw-label" x={at(PRICE) + 16} y="112" fill="#24262a">
        Sale price
      </text>
      <text className="jaw-value" x={at(PRICE) + 16} y="140" fill="#17181a">
        {money(PRICE)}
      </text>
      <g className="jaw" style={{ "--at": `${at(amount)}px` }}>
        <image className="metal" href={slider} x={-WIDTH / 2} width={WIDTH} height="300" />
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
          You sold for {money(PRICE)} tUSD and only you know it. Drag the caliper to see how much a withdrawal gives away.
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
            <dt>Always public</dt>
            <dd>Who sells, who is invited, the two tokens, the closing time and every deposit.</dd>
          </div>
          <div>
            <dt>Up to four buyers</dt>
            <dd>The seller picks them for each sale. On equal bids, the earlier one wins.</dd>
          </div>
          <div>
            <dt>Prototype</dt>
            <dd>It runs on BSC testnet with test tokens. Nobody has audited the contract.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
