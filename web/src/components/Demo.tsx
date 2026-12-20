import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

const VIEWERS = ["Anyone on chain", "Seller", "Maker B"] as const;
type Viewer = (typeof VIEWERS)[number];

/** Example figures, and who the contract's access rules let read each one after settlement. */
const ROWS: { label: string; value: string; readers: Viewer[] }[] = [
  { label: "Block size", value: "500 tBNBx", readers: ["Seller", "Maker B"] },
  { label: "Seller's floor", value: "298,000 tUSD", readers: ["Seller"] },
  { label: "Quote from maker A", value: "296,500 tUSD", readers: [] },
  { label: "Quote from maker B", value: "301,200 tUSD", readers: ["Maker B"] },
  { label: "Quote from maker C", value: "299,000 tUSD", readers: [] },
  { label: "Quote from maker D", value: "297,400 tUSD", readers: [] },
  { label: "Sale price", value: "301,200 tUSD", readers: ["Seller"] },
  { label: "Winning maker", value: "Maker B", readers: ["Seller"] },
  { label: "Did maker B win", value: "Yes", readers: ["Maker B"] },
];

export function Demo() {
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
          {ROWS.map((row) => {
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
        <figcaption>
          A simulation with example figures. Nothing is encrypted or sent here. It follows the access rules in the
          contract.
        </figcaption>
      </figure>
    </MotionConfig>
  );
}
