import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { BLOCK_SIZE, settle, usd, type Example } from "../lib/example";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Each step: what happens, the values involved, and what an observer gets instead of them. */
function steps(example: Example) {
  const { best, sold } = settle(example);
  return [
    {
      title: "The seller opens a request",
      text: "Block size and floor are encrypted in the browser. The block moves into escrow as a sealed amount.",
      values: [
        ["Block size", BLOCK_SIZE],
        ["Floor", usd(example.floor)],
      ],
      public: "Who sells, who is invited, the token pair and the deadline.",
    },
    {
      title: "Makers answer with one sealed total",
      text: "The quote is escrowed as it is sent. The contract keeps the highest one without reading any of them.",
      values: [["Maker B's quote", usd(example.quoteB)]],
      public: "That maker B has quoted.",
    },
    {
      title: "Anyone settles after the deadline",
      text: "The winner gets the block, the seller gets the price and everyone else is refunded, all on sealed balances. Below the floor, everything goes back.",
      values: [["Outcome", sold ? `Sold to maker ${best.maker}` : "Below the floor, returned"]],
      public: "That the request was settled.",
    },
    {
      title: "Each party opens its own result",
      text: "The seller sees the price and the winner. A maker sees whether they won. A wallet signature unlocks it.",
      values: [["Sale price", sold ? usd(best.total) : "No sale"]],
      public: "Nothing new.",
    },
  ];
}

export function HowItWorks({ example }: { example: Example }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".rail-fill",
          { scaleY: 0 },
          { scaleY: 1, ease: "none", scrollTrigger: { trigger: "ol", start: "top 70%", end: "bottom 70%", scrub: true } },
        );
        // The value is readable as it leaves the browser, then the bar closes over the chain's copy.
        gsap.utils.toArray<HTMLElement>(".exhibit").forEach((exhibit) => {
          gsap.from(exhibit.querySelectorAll(".seal-bar"), {
            scaleX: 0,
            duration: 0.6,
            delay: 0.35,
            stagger: 0.15,
            ease: "power3.inOut",
            scrollTrigger: { trigger: exhibit, start: "top 72%", toggleActions: "play none none reverse" },
          });
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="how" aria-labelledby="how-title">
      <h2 id="how-title">How a block trades</h2>
      <p className="hint">Scroll to seal each value. The figures follow the sliders above.</p>
      <div className="track">
        <span className="rail" aria-hidden="true">
          <span className="rail-fill" />
        </span>
        <ol>
          {steps(example).map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              <table className="exhibit">
                <thead>
                  <tr>
                    <td />
                    <th scope="col">In the browser</th>
                    <th scope="col">On chain</th>
                  </tr>
                </thead>
                <tbody>
                  {step.values.map(([label, value]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td className="clear">{value}</td>
                      <td>
                        <span className="seal-bar" aria-hidden="true" />
                        <span className="visually-hidden">sealed</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="shows">
                <span>Public at this step</span>
                <span>{step.public}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
