import { ReactLenis } from "lenis/react";
import { useAccount } from "wagmi";
import { Balances } from "./components/Balances";
import { NewRequest } from "./components/NewRequest";
import { Requests } from "./components/Requests";
import { Wallet } from "./components/Wallet";
import { deployment } from "./lib/deployment";
import { useReducedMotion } from "motion/react";

function Desk() {
  const { address } = useAccount();
  if (!deployment) return <p className="notice">The contracts are not deployed for this build yet.</p>;
  if (!address) return <p className="notice">Connect a wallet on BSC testnet to sell a block or quote one.</p>;
  return (
    <>
      <Balances deployment={deployment} />
      <NewRequest deployment={deployment} />
      <Requests deployment={deployment} />
    </>
  );
}

export function App() {
  const reduced = useReducedMotion();
  return (
    <>
      {!reduced && <ReactLenis root />}
      <header className="masthead">
        <span className="wordmark">
          BlindRFQ<span className="seal" aria-hidden="true" />
        </span>
        <Wallet />
      </header>
      <main>
        <h1>Sealed quotes for token blocks</h1>
        <p className="lead">
          A seller invites up to four makers. Size, floor, quotes and the winner stay encrypted on BNB Chain.
        </p>
        <Desk />
        <section aria-labelledby="visible-title">
          <h2 id="visible-title">What the chain can see</h2>
          <p>
            Public: who sells, who is invited, the token pair, the deadline, and every deposit and withdrawal amount.
            Sealed: the block size, the floor, each quote, who won and at what price.
          </p>
        </section>
      </main>
    </>
  );
}
