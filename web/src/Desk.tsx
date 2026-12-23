import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useAccount } from "wagmi";
import { ZamaProvider } from "@zama-fhe/react-sdk";
import { Balances } from "./components/Balances";
import { NewRequest } from "./components/NewRequest";
import { Requests } from "./components/Requests";
import { TestMakers } from "./components/TestMakers";
import { Wallet } from "./components/Wallet";
import { wagmiConfig, zamaConfig } from "./config";
import type { Deployment } from "./lib/deployment";

const queryClient = new QueryClient();

function Counter({ deployment }: { deployment: Deployment }) {
  const { address } = useAccount();
  const [makers, setMakers] = useState("");
  if (!address) {
    return (
      <p className="desk-note">
        {"ethereum" in window
          ? "Connect a wallet on BSC testnet to sell a block or bid on one."
          : "No wallet found in this browser. Install one and switch it to BSC testnet to trade here. The example at the top works without it."}
      </p>
    );
  }
  return (
    <div className="counter">
      <div className="sheets">
        <Balances deployment={deployment} />
        <TestMakers deployment={deployment} onInvite={(invited) => setMakers(invited.join("\n"))} />
        <NewRequest deployment={deployment} makers={makers} onMakers={setMakers} />
      </div>
      <Requests deployment={deployment} />
    </div>
  );
}

/** The trading desk with everything that needs a wallet or encryption. */
export default function Desk({ deployment }: { deployment: Deployment }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ZamaProvider config={zamaConfig}>
          <Wallet />
          <Counter deployment={deployment} />
        </ZamaProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
