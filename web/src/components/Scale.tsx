import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import { ZamaLogo } from "./Logos";
import { BUYERS, PAINT, bidsWith, weigh } from "../lib/tender";

interface Step {
  left: string;
  right: string;
  /** Beam angle in degrees: positive sinks the right pan. */
  tilt: number;
  title: string;
  code: string;
}

function LockedBox({ label }: { label: string }) {
  const index = BUYERS.indexOf(label as (typeof BUYERS)[number]);
  const paint = index < 0 ? "#3a0f10" : PAINT[index];
  return (
    <g>
      <path fill={paint} d="M-46-78h92V0h-92z" />
      <path fill="#fff" opacity=".18" d="M-46-78h92v8h-92z" />
      <path fill={paint} d="M-52-92h104v16H-52z" />
      <path fill="#d9a743" d="M-28-97h56v6h-56z" />
      <text y={index < 0 ? -44 : -36} fontSize={index < 0 ? 17 : 42} fill={index === 1 ? "#2a0c0d" : "#fff6e4"}>
        {label}
      </text>
      <path fill="#d9a743" d="M-9-24h18V-6H-9z" />
      <path fill="none" stroke="#efe9dd" strokeWidth="3" d="M-5-24v-3a5 5 0 0 1 10 0v3" />
    </g>
  );
}

export function Scale({ bid }: { bid: number }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  const steps = useMemo<Step[]>(() => {
    const { steps: rounds, winner, sold } = weigh(bidsWith(bid));
    return [
      ...rounds.map((round) => ({
        left: round.holder,
        right: round.challenger,
        tilt: round.heavier ? 11 : -11,
        title: round.heavier
          ? `${round.challenger} outweighs ${round.holder} and takes its place`
          : `${round.holder} stays. ${round.challenger} gets its money back`,
        code: "FHE.select(FHE.gt(quote, best), quote, best)",
      })),
      {
        left: BUYERS[winner],
        right: "MINIMUM",
        tilt: sold ? -11 : 11,
        title: sold ? `${BUYERS[winner]} beats the seller's minimum, so the block is sold` : "The seller's minimum is heavier, so nothing is sold",
        code: "FHE.ge(best, reserve)",
      },
    ];
  }, [bid]);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        ScrollTrigger.create({
          trigger: ".scale-pin",
          start: "top top",
          end: "+=220%",
          pin: true,
          onUpdate: ({ progress }) => setActive(Math.min(steps.length - 1, Math.floor(progress * steps.length))),
        });
      });
      gsap.matchMedia().add("(prefers-reduced-motion: reduce)", () => setActive(steps.length - 1));
    },
    { scope: root },
  );

  const step = steps[active];
  const turn = { type: "spring", stiffness: 60, damping: 8 } as const;
  return (
    <section className="scale" id="scale" ref={root} aria-labelledby="scale-title">
      <div className="scale-pin">
        <div className="scale-copy">
          <h2 id="scale-title">The highest bid wins, still locked</h2>
          <ol className="tally" aria-label="Comparisons">
            {steps.map((item, i) => (
              <li key={i} className={i <= active ? "done" : undefined}>
                {item.right === "MINIMUM" ? "Minimum" : item.right}
              </li>
            ))}
          </ol>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={active} initial={{ y: 14 }} animate={{ y: 0 }} exit={{ y: -8 }} transition={{ duration: 0.16 }}>
              <p className="verdict">{step.title}</p>
              <code>{step.code}</code>
            </motion.div>
          </AnimatePresence>
          <p className="runs-on">
            The comparison uses
            <ZamaLogo ink="black" />
          </p>
          <p className="fine">
            The weights use the bid you set above. The tilt is drawn for you only: on the chain it is encrypted too
          </p>
        </div>
        <svg className="balance" viewBox="-330 -330 660 500" role="img" aria-label={step.title}>
          <ellipse cx="0" cy="152" rx="250" ry="14" fill="#2a0c0d" opacity=".16" />
          <path fill="#b9842b" d="M-120 150h240l-16-26q-88-6-90-44V-190h-28V80q-2 38-90 44z" />
          <path fill="#e0b256" d="M-14-190h9V84q-1 30-60 40 47-16 51-44z" />
          <motion.g animate={{ rotate: step.tilt }} transition={turn} style={{ originX: "0px", originY: "-196px", transformBox: "view-box" }}>
            <path fill="#c9973a" d="M-232-204Q-110-236 0-234q110-2 232 30v14Q110-212 0-206q-110-6-232 16z" />
          </motion.g>
          <circle cy="-214" r="20" fill="#e0b256" />
          <circle cy="-214" r="8" fill="#7c5212" />
          {[-1, 1].map((side) => {
            const angle = (step.tilt * Math.PI) / 180;
            return (
              <motion.g
                key={side}
                animate={{ x: side * 226 * Math.cos(angle), y: -196 + side * 226 * Math.sin(angle) }}
                transition={turn}
              >
                <path fill="none" stroke="#a87724" strokeWidth="4" d="M0 0-74 188M0 0 74 188" />
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.g
                    key={side < 0 ? step.left : step.right}
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 188, opacity: 1 }}
                    exit={{ y: 60, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 120, damping: 14 }}
                  >
                    <LockedBox label={side < 0 ? step.left : step.right} />
                  </motion.g>
                </AnimatePresence>
                <path fill="#c9973a" d="M-88 186H88q-10 34-88 36-78-2-88-36z" />
              </motion.g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
