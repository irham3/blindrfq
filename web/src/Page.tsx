import { useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MotionConfig } from "motion/react";
import { ContractCode } from "./components/ContractCode";
import { DeskSection } from "./components/DeskSection";
import { Drawers } from "./components/Drawers";
import { Hero } from "./components/Hero";
import { Limits } from "./components/Limits";
import { BnbChainLogo, ZamaLogo } from "./components/Logos";
import { Mark } from "./components/Mark";
import { PublicRecord } from "./components/PublicRecord";
import { SaleRun } from "./components/SaleRun";
import { SmoothScroll } from "./components/SmoothScroll";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const LINKS = [
  { href: "#record", label: "A real sale" },
  { href: "#run", label: "How it runs" },
  { href: "#keys", label: "Who can read" },
  { href: "#contract", label: "Contract" },
  { href: "#limits", label: "Limits" },
];

export function Page() {
  const [paused, setPaused] = useState(false);
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <a className="skip" href="#desk">
        Skip to the app
      </a>
      <header className="nav">
        <div className="wrap">
          <a className="brand" href="#top">
            <Mark />
            BlindRFQ
          </a>
          <nav aria-label="Page">
            {LINKS.map(({ href, label }) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <a className="btn white" href="#desk">
            Open the app
          </a>
        </div>
      </header>
      <main id="top">
        <Hero paused={paused} onPause={setPaused} />
        <PublicRecord />
        <SaleRun paused={paused} />
        <Drawers />
        <ContractCode />
        <Limits />
        <DeskSection />
      </main>
      <footer>
        <div className="wrap">
          <a className="brand" href="#top">
            <Mark />
            BlindRFQ
          </a>
          <p>
            Built on
            <a href="https://www.bnbchain.org">
              <BnbChainLogo />
            </a>
          </p>
          <p>
            Uses
            <a href="https://www.zama.org">
              <ZamaLogo />
            </a>
          </p>
          <p className="owners">The BNB Chain and Zama logos belong to their owners, who do not endorse this project</p>
        </div>
      </footer>
    </MotionConfig>
  );
}
