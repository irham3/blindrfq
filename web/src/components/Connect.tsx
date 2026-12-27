import type { NextStep } from "../lib/useNextStep";
import { PHOTOS } from "../lib/photo";
import { PICTURES } from "../lib/pictures";
import { NextStepBar } from "./NextStepBar";

export function Connect({ step }: { step: NextStep }) {
  return (
    <section className="sheet connect" aria-labelledby="connect-title">
      <img src={PICTURES.chain} alt="" width={PHOTOS.chain.width} height={PHOTOS.chain.height} />
      <h2 id="connect-title">Connect a wallet to sell or bid</h2>
      <NextStepBar step={step} />
      <p className="hint">
        No wallet? <a href="/">Seal an example bid</a> on the front page.
      </p>
    </section>
  );
}
