import { lazy, Suspense, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useInView } from "motion/react";
import still from "../assets/still.jpg";
import { deployment } from "../lib/deployment";
import { MOTION_OK } from "../lib/motion";

const Desk = lazy(() => import("../Desk"));

/** The app itself. Wallet and encryption code is large, so it loads only when the visitor nears it. */
export function DeskSection() {
  const root = useRef<HTMLElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const near = useInView(root, { once: true, margin: "900px" });
  const opening = <p className="desk-note">Opening the app. It needs JavaScript and a wallet on BSC testnet</p>;

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.fromTo(
        picture.current,
        { scale: 1.14 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: picture.current, start: "top bottom", end: "bottom bottom", scrub: true } },
      );
    });
  });

  return (
    <section className="desk" id="desk" ref={root} aria-labelledby="desk-title">
      <div className="desk-top">
        <img ref={picture} src={still} alt="" width="1300" height="900" loading="lazy" />
        <div className="wrap">
          <h2 id="desk-title">Put a block up for sealed bids</h2>
          <p className="sub">
            You need a wallet on BSC testnet with a little tBNB. The app can create two test buyers for you
          </p>
          <p className="acts">
            <a className="btn dark" href="https://github.com/irham3/blindrfq">
              Read the code
            </a>
            {deployment && (
              <a className="btn dark" href={`https://testnet.bscscan.com/address/${deployment.desk}`}>
                See the contract
              </a>
            )}
          </p>
        </div>
      </div>
      <div className="wrap app">
        {!deployment && (
          <p className="desk-note">
            The contracts are not on BSC testnet yet, so there is nothing to trade here. The example at the top follows
            the same rules
          </p>
        )}
        {deployment && (near ? <Suspense fallback={opening}><Desk deployment={deployment} /></Suspense> : opening)}
      </div>
    </section>
  );
}
