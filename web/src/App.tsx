import "lenis/dist/lenis.css";
import { lazy, Suspense, useState } from "react";
import { useAccount } from "wagmi";
import { Access } from "./components/Access";
import { Balances } from "./components/Balances";
import { Demo } from "./components/Demo";
import { HowItWorks } from "./components/HowItWorks";
import { NewRequest } from "./components/NewRequest";
import { Requests } from "./components/Requests";
import { SmoothScroll } from "./components/SmoothScroll";
import { TestMakers } from "./components/TestMakers";
import { Wallet } from "./components/Wallet";
import { deployment } from "./lib/deployment";
import { INITIAL } from "./lib/example";
import logo from "./assets/logo.svg";

const SealedLedger = lazy(() => import("./components/SealedLedger"));

function Desk() {
  const { address } = useAccount();
  const [makers, setMakers] = useState("");
  if (!deployment) {
    return (
      <p className="notice">
        The contracts are not deployed for this build yet, so there is nothing to trade. The example and the steps
        above show how the desk works.
      </p>
    );
  }
  if (!address) {
    return (
      <p className="notice">
        {"ethereum" in window
          ? "Connect a wallet on BSC testnet to sell a block or quote one."
          : "No wallet found in this browser. Install one and switch it to BSC testnet to trade here. The example above works without it."}
      </p>
    );
  }
  return (
    <>
      <Balances deployment={deployment} />
      <TestMakers deployment={deployment} onInvite={(invited) => setMakers(invited.join("\n"))} />
      <NewRequest deployment={deployment} makers={makers} onMakers={setMakers} />
      <Requests deployment={deployment} />
    </>
  );
}

export function App() {
  const [example, setExample] = useState(INITIAL);
  return (
    <>
      <SmoothScroll />
      <header className="masthead">
        <a href="#top" className="wordmark">
          <img src={logo} alt="BlindRFQ" width="132" height="28" />
        </a>
        <nav aria-label="Page">
          <a href="#desk">Desk</a>
          <a href="https://github.com/irham3/blindrfq">Code</a>
        </nav>
        <Wallet />
      </header>
      <main id="top">
        <div className="hero">
          <Suspense fallback={null}>
            <SealedLedger />
          </Suspense>
          <div className="pitch">
            <h1>Sealed quotes for token blocks</h1>
            <p>Size, floor, quotes and the winner stay encrypted on BNB Chain.</p>
          </div>
          <Demo example={example} onChange={setExample} />
        </div>
        <HowItWorks example={example} />
        <section id="desk" className="band" aria-labelledby="desk-title">
          <h2 id="desk-title">The desk</h2>
          <Desk />
        </section>
        <Access />
        <section className="reading" aria-labelledby="limits-title">
          <h2 id="limits-title">What stays public</h2>
          <p>
            Addresses, the token pair, the deadline and every deposit and withdrawal amount are visible to anyone. A
            large deposit just before a request hints at its size, so deposit early and in round amounts.
          </p>
          <p className="hint">Built with Zama FHE. Runs on BSC testnet with test tokens.</p>
        </section>
      </main>
    </>
  );
}
