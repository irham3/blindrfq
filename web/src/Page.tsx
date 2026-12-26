import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Hero } from "./components/Hero";
import { Keys } from "./components/Keys";
import { Ledger } from "./components/Ledger";
import { BnbChainLogo, ZamaLogo } from "./components/Logos";
import { Mark } from "./components/Mark";
import { Scale } from "./components/Scale";
import { SmoothScroll } from "./components/SmoothScroll";
import { deployment } from "./lib/deployment";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Desk = lazy(() => import("./Desk"));

/** Wallet and encryption code is large, so it loads only when the visitor nears the desk. */
function DeskSection() {
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!root.current || !deployment) return;
    const watcher = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "900px" });
    watcher.observe(root.current);
    return () => watcher.disconnect();
  }, []);
  const opening = <p className="desk-note">Opening the app. It needs JavaScript and a wallet on BSC testnet.</p>;

  return (
    <section className="desk" id="desk" ref={root} aria-labelledby="desk-title">
      <h2 id="desk-title">The app: sell a block or bid on one</h2>
      {!deployment && (
        <p className="desk-note">
          The contracts are not on BSC testnet yet, so there is nothing to trade here. The example at the top follows
          the same rules.
        </p>
      )}
      {deployment && (near ? <Suspense fallback={opening}><Desk deployment={deployment} /></Suspense> : opening)}
    </section>
  );
}

export function Page() {
  const [bid, setBid] = useState(301_200);
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <a className="skip" href="#desk">
        Skip to the app
      </a>
      <Hero bid={bid} onBid={setBid} />
      <main>
        <Ledger />
        <Scale bid={bid} />
        <Keys />
        <DeskSection />
        <section className="notice-wall" aria-labelledby="notice-title">
          <div className="notice">
            <span className="tack" aria-hidden="true" />
            <h2 id="notice-title">What stays public</h2>
            <p>Who sells, who was invited, which tokens, and when bidding closed.</p>
            <p>
              Every deposit and withdrawal amount. If you sell for 301,200 and withdraw 300,000 right after, that number
              gives the price away. Withdraw later, in round amounts that don't match the sale.
            </p>
            <p>
              BlindRFQ is a prototype with test tokens and no audit.
              {!deployment && " Its contracts are not on BNB Smart Chain testnet yet."}
            </p>
          </div>
        </section>
      </main>
      <footer>
        <a className="brand" href="#top">
          <Mark />
          BlindRFQ
        </a>
        <p className="built-on">
          <span>
            Built on
            <a href="https://www.bnbchain.org">
              <BnbChainLogo />
            </a>
          </span>
          <span>
            Uses
            <a href="https://www.zama.org">
              <ZamaLogo />
            </a>
          </span>
        </p>
        <a className="plain" href="https://github.com/irham3/blindrfq">
          Read the code on GitHub
        </a>
        {deployment && (
          <a className="plain" href={`https://testnet.bscscan.com/address/${deployment.desk}`}>
            See the contract on BSC testnet
          </a>
        )}
        <p className="marks">The BNB Chain and Zama logos belong to their owners, who do not endorse this project.</p>
      </footer>
    </MotionConfig>
  );
}
