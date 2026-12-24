import { Fragment, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { LockKey } from "@phosphor-icons/react";
import { BnbChainLogo } from "./Logos";

/** Logs of one full sale, recorded on a local chain by scripts/local-flow.sh. Handles are the ones in the calldata. */
const ROWS: { event: string; who: string; open: string; sealed?: string }[] = [
  { event: "Deposited", who: "Seller", open: "500 tBNBx", sealed: "" },
  { event: "Deposited", who: "Buyers A to D", open: "400,000 tUSD each", sealed: "" },
  { event: "RequestCreated", who: "Seller", open: "500 tBNBx, minimum 298,000", sealed: "0x8f0e…0500" },
  { event: "QuoteSubmitted", who: "Buyer A", open: "296,500 tUSD", sealed: "0xe957…0500" },
  { event: "QuoteSubmitted", who: "Buyer B", open: "301,200 tUSD", sealed: "0x69c1…0500" },
  { event: "QuoteSubmitted", who: "Buyer C", open: "299,000 tUSD", sealed: "0x23dd…0500" },
  { event: "QuoteSubmitted", who: "Buyer D", open: "297,400 tUSD", sealed: "0x53e6…0500" },
  { event: "RequestSettled", who: "Anyone", open: "Sold to B for 301,200", sealed: "No result shown" },
  { event: "WithdrawalRequested", who: "Seller", open: "300,000 tUSD", sealed: "" },
];

export function Ledger() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".cover", {
          clipPath: "inset(0 100% 0 0)",
          duration: 0.5,
          stagger: 0.12,
          ease: "power2.inOut",
          scrollTrigger: { trigger: ".book", start: "top 62%" },
        });
        gsap.from(".book", {
          rotationX: 16,
          y: 70,
          transformOrigin: "50% 100%",
          ease: "none",
          scrollTrigger: { trigger: ".book", start: "top bottom", end: "top 45%", scrub: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section className="ledger" ref={root} aria-labelledby="ledger-title">
      <h2 id="ledger-title">The same sale on a public explorer</h2>
      <p className="lede">Anyone can read every line below. On an ordinary contract that gives the trade away. On BlindRFQ the amounts stay locked</p>
      <div className="book">
        <p className="book-chain">
          <BnbChainLogo />
          Public record
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Event</th>
              <th scope="col">Ordinary contract</th>
              <th scope="col">On BlindRFQ</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.event + row.who}>
                <th scope="row">
                  {row.event.split(/(?=[A-Z])/).map((word) => (
                    <Fragment key={word}>
                      {word}
                      <wbr />
                    </Fragment>
                  ))}
                  <small>{row.who}</small>
                </th>
                <td>{row.open}</td>
                <td>
                  {row.sealed ? (
                    <span className="cover">
                      <LockKey weight="fill" aria-hidden="true" />
                      {row.sealed}
                    </span>
                  ) : (
                    row.open
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fine">
        Right page: events and ciphertext handles from a full run on a local test chain, 23 December 2026. Left page:
        what the same calls would log in the clear
      </p>
    </section>
  );
}
