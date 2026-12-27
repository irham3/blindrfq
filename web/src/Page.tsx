import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MotionConfig } from "motion/react";
import { Drawers } from "./components/Drawers";
import { Hero } from "./components/Hero";
import { Limits } from "./components/Limits";
import { Mark } from "./components/Mark";
import { PublicRecord } from "./components/PublicRecord";
import { SaleRun } from "./components/SaleRun";
import { SmoothScroll } from "./components/SmoothScroll";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const LINKS = [
  { href: "#record", label: "A real sale" },
  { href: "#keys", label: "Who can read" },
  { href: "#limits", label: "Limits" },
  { href: "/docs", label: "Docs" },
];

export function Page() {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <a className="skip" href="#top">
        Skip to the content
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
          <a className="btn white" href="/app">
            Open the app
          </a>
        </div>
      </header>
      <main id="top">
        <Hero />
        <PublicRecord />
        <SaleRun />
        <Drawers />
        <Limits />
      </main>
      <footer>
        <div className="wrap">
          <a className="brand" href="#top">
            <Mark />
            BlindRFQ
          </a>
          <nav aria-label="Project">
            <a href="/app">App</a>
            <a href="/docs">Docs</a>
            <a href="https://github.com/irham3/blindrfq">Source on GitHub</a>
            <a href="https://github.com/irham3/blindrfq/blob/main/SECURITY.md">Security</a>
          </nav>
          <p className="owners">The BNB Chain and Zama logos belong to their owners, who do not endorse this project.</p>
        </div>
      </footer>
    </MotionConfig>
  );
}
