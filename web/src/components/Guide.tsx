import { Check } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { NextStep } from "../lib/useNextStep";
import { PHOTOS } from "../lib/photo";
import { PICTURES } from "../lib/pictures";
import { NextStepBar } from "./NextStepBar";

const STEPS = [
  { title: "Connect a wallet", why: "It signs for you. Its keys never reach this page." },
  { title: "Get free test BNB", why: "About 0.001 pays every fee. BNB Chain gives it away on Telegram." },
  {
    title: "Sell a block, or bid on one",
    why: "One button mints free test tokens. If you know no buyers, the app makes two test buyers for you.",
  },
] as const;

/** The way from no wallet to a sale. The step the visitor is on holds the button. */
export function Guide({ step }: { step: NextStep | undefined }) {
  const current = step ? (step.stage === "gas" ? 1 : 0) : 2;
  const action: ReactNode = step ? (
    <NextStepBar step={step} />
  ) : (
    <div className="next-step">
      <a className="btn white" href="#sell">
        Sell a block
      </a>
      <a className="btn dark" href="#bid">
        Bid on a block
      </a>
    </div>
  );
  return (
    <section className="sheet guide" aria-labelledby="guide-title">
      <img src={PICTURES.chain} alt="" width={PHOTOS.chain.width} height={PHOTOS.chain.height} />
      <h2 id="guide-title">{current === 2 ? "Your wallet is ready" : "Start here"}</h2>
      <ol>
        {STEPS.map(({ title, why }, index) => (
          <li key={title} className={index < current ? "done" : undefined} aria-current={index === current ? "step" : undefined}>
            <span className="number" aria-hidden="true">
              {index < current ? <Check weight="bold" /> : index + 1}
            </span>
            <div>
              <h3>
                {title}
                {index < current && <span className="visually-hidden">, done</span>}
              </h3>
              {(index > current || (index === current && step?.stage !== "gas")) && <p className="hint">{why}</p>}
              {index === current && action}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
