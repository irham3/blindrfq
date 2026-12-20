import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STEPS = [
  {
    title: "The seller opens a request",
    text: "Block size and floor are encrypted in the browser. The block moves into escrow as a sealed amount.",
    public: "Who sells, who is invited, the token pair and the deadline",
  },
  {
    title: "Makers answer with one sealed total",
    text: "The quote is escrowed as it is sent. The contract keeps the highest one without reading any of them.",
    public: "That a maker has quoted",
  },
  {
    title: "Anyone settles after the deadline",
    text: "The winner gets the block, the seller gets the price and everyone else is refunded, all on sealed balances. Below the floor, everything goes back.",
    public: "That the request was settled",
  },
  {
    title: "Each party opens its own result",
    text: "The seller sees the price and the winner. A maker sees whether they won. A wallet signature unlocks it.",
    public: "Nothing new",
  },
];

export function HowItWorks() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".rail-fill",
          { scaleY: 0 },
          { scaleY: 1, ease: "none", scrollTrigger: { trigger: "ol", start: "top 70%", end: "bottom 70%", scrub: true } },
        );
        gsap.utils.toArray<HTMLElement>(".step-cover").forEach((cover) => {
          gsap.to(cover, { scaleX: 0, ease: "power2.out", scrollTrigger: { trigger: cover, start: "top 75%" } });
        });
      });
      gsap.matchMedia().add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(".step-cover", { scaleX: 0 });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="how" aria-labelledby="how-title">
      <h2 id="how-title">How a block trades</h2>
      <div className="track">
        <span className="rail" aria-hidden="true">
          <span className="rail-fill" />
        </span>
        <ol>
          {STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              <p className="shows">
                <span>The chain shows</span>
                <span className="redacted">
                  {step.public}
                  <span className="step-cover" aria-hidden="true" />
                </span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
