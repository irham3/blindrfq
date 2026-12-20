import { useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { BLOCK_SIZE, settle, usd, type Example } from "../lib/example";

const VIEWERS = ["Anyone on chain", "Seller", "Maker B"] as const;
type Viewer = (typeof VIEWERS)[number];

/** A value that is either readable or struck out, following the contract's access rules. */
function Field({ label, value, open }: { label: string; value: string; open: boolean }) {
  return (
    <div className="field">
      <dt>{label}</dt>
      <dd>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? "open" : "sealed"}
            initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {open ? (
              <span className="clear">{value}</span>
            ) : (
              <>
                <span className="bar" aria-hidden="true" />
                <span className="visually-hidden">sealed</span>
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </dd>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  onChange: (value: number) => void;
}

function Slider({ label, value, min, onChange }: SliderProps) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={305_000}
        step={100}
        value={value}
        aria-valuetext={usd(value)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Side({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="side" aria-label={title}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

interface Props {
  example: Example;
  onChange: (example: Example) => void;
}

/** The two parties face each other and the price they never show sits between them. */
export function Demo({ example, onChange }: Props) {
  const [viewer, setViewer] = useState<Viewer>("Anyone on chain");
  const { quotes, best, sold } = settle(example);
  const seller = viewer === "Seller";
  const makerB = viewer === "Maker B";

  return (
    <MotionConfig reducedMotion="user">
      <figure className="trade">
        <Side title="Seller">
          <dl>
            <Field label="Block" value={BLOCK_SIZE} open={seller || makerB} />
            <Field label="Floor" value={usd(example.floor)} open={seller} />
          </dl>
          <Slider label="Drag the floor" value={example.floor} min={295_000} onChange={(floor) => onChange({ ...example, floor })} />
        </Side>

        <div className="price">
          <p className="hint">Sale price</p>
          <div className="price-value" aria-live="polite">
            {seller ? (
              <span className="clear">{sold ? usd(best.total) : "No sale"}</span>
            ) : (
              <>
                <span className="bar" aria-hidden="true" />
                <span className="visually-hidden">sealed</span>
              </>
            )}
          </div>
          <dl>
            <Field label="Winner" value={sold ? `Maker ${best.maker}` : "Nobody"} open={seller} />
            <Field label="Did maker B win" value={sold && best.maker === "B" ? "Yes" : "No, refunded"} open={makerB} />
          </dl>
          <fieldset>
            <legend>Read it as</legend>
            {VIEWERS.map((name) => (
              <label key={name}>
                <input type="radio" name="viewer" checked={viewer === name} onChange={() => setViewer(name)} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <Side title="Invited makers">
          <dl>
            {quotes.map(({ maker, total }) => (
              <Field key={maker} label={`Maker ${maker}`} value={usd(total)} open={makerB && maker === "B"} />
            ))}
          </dl>
          <Slider label="Drag maker B's quote" value={example.quoteB} min={290_000} onChange={(quoteB) => onChange({ ...example, quoteB })} />
        </Side>

        <figcaption>
          A simulation with example figures. Nothing is encrypted or sent here. It follows the access rules in the
          contract.
        </figcaption>
      </figure>
    </MotionConfig>
  );
}
