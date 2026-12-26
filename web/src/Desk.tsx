import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useAccount } from "wagmi";
import { ZamaProvider } from "@zama-fhe/react-sdk";
import { Balances } from "./components/Balances";
import { CopyButton } from "./components/CopyButton";
import { NewRequest } from "./components/NewRequest";
import { NextStepBar } from "./components/NextStepBar";
import { Requests } from "./components/Requests";
import { TestMakers } from "./components/TestMakers";
import { wagmiConfig, zamaConfig } from "./config";
import type { Deployment } from "./lib/deployment";
import { invitedLot } from "./lib/invite";
import type { Role } from "./lib/sale";
import { useAction } from "./lib/useAction";
import { useNextStep } from "./lib/useNextStep";

const invited = invitedLot();
const queryClient = new QueryClient();

interface Props {
  deployment: Deployment;
  role: Role;
}

function Bidder({ deployment }: { deployment: Deployment }) {
  const { address } = useAccount();
  const next = useNextStep(deployment, "buyer", useAction());
  return (
    <section aria-labelledby="bid-title">
      <h2 id="bid-title">Bid on a block</h2>
      <p className="hint">
        {invited
          ? `You are invited to lot ${invited}. Your bid is encrypted before it leaves this browser.`
          : "Send the seller your wallet address. They invite it and send back a link that opens the lot here."}
      </p>
      {next && <NextStepBar step={next} />}
      {!next && address && !invited && <CopyButton text={address} label="Copy my address" />}
    </section>
  );
}

function Seller({ deployment }: { deployment: Deployment }) {
  const { address } = useAccount();
  const [makers, setMakers] = useState("");
  const next = useNextStep(deployment, "seller", useAction());
  return (
    <>
      <NewRequest deployment={deployment} makers={makers} onMakers={setMakers} next={next} />
      {address && <TestMakers deployment={deployment} onInvite={(buyers) => setMakers(buyers.join("\n"))} />}
    </>
  );
}

function Counter({ deployment, role }: Props) {
  const { address } = useAccount();
  return (
    <div className="counter">
      <div className="sheets">
        {role === "seller" ? <Seller deployment={deployment} /> : <Bidder deployment={deployment} />}
        {address && <Balances deployment={deployment} />}
      </div>
      <Requests deployment={deployment} invited={invited} />
    </div>
  );
}

/** The trading desk with everything that needs a wallet or encryption. */
export default function Desk({ deployment, role }: Props) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ZamaProvider config={zamaConfig}>
          <Counter deployment={deployment} role={role} />
        </ZamaProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
