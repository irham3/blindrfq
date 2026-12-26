import { useId, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import { FUNCTIONS, type FunctionId } from "../lib/contractCode";
import { MOTION_OK } from "../lib/motion";
import { ZamaLogo } from "./Logos";

const TOKENS = /(\/\/.*|\b(?:FHE\.\w+|euint64|ebool|externalEuint64)\b|\b(?:function|external|returns|emit|calldata|storage|uint256)\b)/g;

function Source({ text }: { text: string }) {
  // Splitting on a captured group puts every token at an odd position.
  return text.split(TOKENS).map((part, index) => {
    if (index % 2 === 0) return part;
    const kind = part.startsWith("//") ? "note" : /^(FHE|e|externalE)/.test(part) && !/^(emit|external)$/.test(part) ? "sealed-type" : "word";
    return (
      <span key={index} className={kind}>
        {part}
      </span>
    );
  });
}

export function ContractCode() {
  const [picked, setPicked] = useState<FunctionId>("submitQuote");
  const name = useId();
  const editor = useRef<HTMLDivElement>(null);
  const shown = FUNCTIONS.find(({ id }) => id === picked) ?? FUNCTIONS[0];

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from(editor.current, { y: 90, ease: "none", scrollTrigger: { trigger: editor.current, start: "top bottom", end: "top 40%", scrub: true } });
    });
  });

  return (
    <section className="code" id="contract" aria-labelledby="contract-title">
      <div className="wrap code-grid">
        <div>
          <h2 id="contract-title">The contract works on values it can't read</h2>
          <p className="sub">
            These lines come from BlindRFQ.sol. Zama limits how much encrypted work fits in one transaction, so each step
            was measured against that limit
          </p>
          <div className="functions" role="radiogroup" aria-label="Contract function">
            {FUNCTIONS.map((entry) => (
              <label key={entry.id}>
                <input type="radio" name={name} value={entry.id} checked={entry.id === picked} onChange={() => setPicked(entry.id)} />
                <span>{entry.name}</span>
                <code>{entry.id}()</code>
              </label>
            ))}
          </div>
          <div className="gauge" aria-hidden="true">
            <span style={{ "--share": shown.share / 100 }} />
          </div>
          <p className="measured" role="status">
            <strong>{shown.share}%</strong> of the encrypted work Zama allows in one transaction, {shown.units} of 20,000,000
            units
          </p>
          <p className="uses">
            Uses
            <a href="https://www.zama.org">
              <ZamaLogo />
            </a>
          </p>
        </div>
        <div className="editor" ref={editor}>
          <div className="editor-head">
            <span>contracts/src/BlindRFQ.sol</span>
            <a href="https://github.com/irham3/blindrfq/blob/main/contracts/src/BlindRFQ.sol">Open on GitHub</a>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.pre
              key={picked}
              tabIndex={0}
              role="region"
              aria-label="Contract source"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.24 } }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              <code>
                <Source text={shown.source} />
              </code>
            </motion.pre>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
