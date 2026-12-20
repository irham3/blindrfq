import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { BLOCK_SIZE, settle, usd, type Example } from "../lib/example";

const VIEWERS = ["Anyone on chain", "Seller", "Maker B"] as const;
type Viewer = (typeof VIEWERS)[number];

function rows(example: Example): { label: string; value: string; readers: Viewer[] }[] {
  const { quotes, best, sold } = settle(example);
  return [
    { label: "Block size", value: BLOCK_SIZE, readers: ["Seller", "Maker B"] },
    { label: "Seller's floor", value: usd(example.floor), readers: ["Seller"] },
    ...quotes.map(({ maker, total }) => ({
      label: `Quote from maker ${maker}`,
      value: usd(total),
      readers: maker === "B" ? (["Maker B"] as Viewer[]) : [],
    })),
    { label: "Sale price", value: sold ? usd(best.total) : "No sale", readers: ["Seller"] },
    { label: "Winning maker", value: sold ? `Maker ${best.maker}` : "Nobody", readers: ["Seller"] },
    { label: "Did maker B win", value: sold && best.maker === "B" ? "Yes" : "No, refunded", readers: ["Maker B"] },
  ];
}

const SLIDERS = [
  { key: "floor", label: "Seller's floor", min: 295_000, max: 305_000 },
  { key: "quoteB", label: "Maker B's quote", min: 290_000, max: 305_000 },
] as const;

interface Props {
  example: Example;
  onChange: (example: Example) => void;
}

export function Demo({ example, onChange }: Props) {
  const [viewer, setViewer] = useState<Viewer>("Anyone on chain");
  return (
    <MotionConfig reducedMotion="user">
      <figure className="sheet">
        <fieldset>
          <legend>Read the settled request as</legend>
          {VIEWERS.map((name) => (
            <label key={name}>
              <input type="radio" name="viewer" checked={viewer === name} onChange={() => setViewer(name)} />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
        <dl aria-live="polite">
          {rows(example).map((row) => {
            const open = row.readers.includes(viewer);
            return (
              <div key={row.label}>
                <dt>{row.label}</dt>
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
                        <span className="clear">{row.value}</span>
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
          })}
        </dl>
        <div className="controls">
          {SLIDERS.map(({ key, label, min, max }) => (
            <label key={key}>
              <span>
                {label} <output className="clear">{usd(example[key])}</output>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={100}
                value={example[key]}
                onChange={(event) => onChange({ ...example, [key]: Number(event.target.value) })}
              />
            </label>
          ))}
          <p className="hint">Drag, then switch viewers. An observer's sheet never changes.</p>
        </div>
        <figcaption>
          A simulation with example figures. Nothing is encrypted or sent here. It follows the access rules in the
          contract.
        </figcaption>
      </figure>
    </MotionConfig>
  );
}
