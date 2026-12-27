import { useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useAccount } from "wagmi";
import { ZamaProvider } from "@zama-fhe/react-sdk";
import type { Address } from "viem";
import { Account } from "./components/Account";
import { AppFrame } from "./components/AppFrame";
import { Balances } from "./components/Balances";
import { Connect } from "./components/Connect";
import { CopyButton } from "./components/CopyButton";
import { Lots } from "./components/Lots";
import { NewRequest } from "./components/NewRequest";
import { NextStepBar } from "./components/NextStepBar";
import { TestMakers } from "./components/TestMakers";
import { wagmiConfig, zamaConfig } from "./config";
import type { Deployment } from "./lib/deployment";
import { VIEWS, lotIn, type View } from "./lib/routes";
import type { Role } from "./lib/sale";
import { useAction } from "./lib/useAction";
import { useLots } from "./lib/useLots";
import { useNextStep } from "./lib/useNextStep";
import { useView } from "./lib/useView";

const invited = lotIn(location.search);
const queryClient = new QueryClient();

const HEADINGS: Record<View, { title: string; lead: string }> = {
  lots: { title: "Lots on the desk", lead: "Sellers, buyers and closing times are public. Sizes, bids and prices are codes to everyone else." },
  sell: { title: "Sell a block", lead: "Only you and the buyers you invite can read the size. Only you can read your minimum." },
  bid: { title: "Bid on a block", lead: "Your bid is encrypted before it leaves this browser. Losing bids are refunded." },
  mine: { title: "My lots", lead: "The lots you are selling. When bidding closes, pick the winner and read your price." },
  balances: { title: "Balances", lead: "Deposit and withdrawal amounts are public. Bids and sales in between are not." },
};
const SPENDS: Partial<Record<View, Role>> = { sell: "seller", bid: "buyer" };

interface Props {
  deployment: Deployment;
}

/** What anyone can read. An invitation comes first, so the buyer sees the lot before connecting. */
function PublicDesk({ deployment }: Props) {
  const [onlyInvited, setOnlyInvited] = useState(invited !== undefined);
  const { lots, error } = useLots(deployment);
  const step = useNextStep(deployment, undefined, useAction());
  const shown = onlyInvited ? lots?.filter(({ id }) => id === invited) : lots;
  return (
    <AppFrame>
      <div className="public-desk">
        <div className="desk-view">
          <h1>{onlyInvited ? `You are invited to lot ${invited}` : HEADINGS.lots.title}</h1>
          <p className="lead">{onlyInvited ? "Connect the wallet the seller invited, then enter your bid." : HEADINGS.lots.lead}</p>
          <Lots
            deployment={deployment}
            lots={shown}
            error={error}
            empty={onlyInvited ? `Lot ${invited} is not on this desk. Ask the seller for the link again.` : "No lots yet. Connect a wallet and sell the first block."}
          />
          {onlyInvited && (
            <button type="button" className="btn dark" onClick={() => setOnlyInvited(false)}>
              Show every lot
            </button>
          )}
        </div>
        {step && <Connect step={step} />}
      </div>
    </AppFrame>
  );
}

/** Adds addresses to the invitation list without dropping what was typed there. */
const withBuyers = (typed: string, buyers: Address[]) => [...new Set([...typed.split(/[\s,]+/).filter(Boolean), ...buyers])].join("\n");

function Sell({ deployment, blocked }: Props & { blocked: boolean }) {
  const [makers, setMakers] = useState("");
  return (
    <div className="sheets">
      <NewRequest deployment={deployment} makers={makers} onMakers={setMakers} blocked={blocked} onOpened={() => (location.hash = "#mine")} />
      <TestMakers deployment={deployment} onInvite={(buyers) => setMakers((typed) => withBuyers(typed, buyers))} />
    </div>
  );
}

function Bid({ deployment, address, lots, error }: Props & ReturnType<typeof useLots> & { address: Address }) {
  const mine = lots?.filter(({ buyers }) => buyers.includes(address));
  const uninvited = lots && invited !== undefined && !mine?.some(({ id }) => id === invited);
  return (
    <>
      {uninvited && (
        <p className="failed">
          {lots.some(({ id }) => id === invited)
            ? `The seller did not invite this wallet to lot ${invited}. Send them your address and ask for a new lot.`
            : `Lot ${invited} is not on this desk. Ask the seller for the link again.`}
        </p>
      )}
      {!(uninvited && mine?.length === 0) && (
        <Lots
          deployment={deployment}
          lots={mine}
          error={error}
          empty="No seller has invited this wallet yet. Send them your address and they send back a link."
        />
      )}
      <CopyButton text={address} label="Copy my address" />
    </>
  );
}

function ViewBody({ deployment, address, view, blocked }: Props & { address: Address; view: View; blocked: boolean }) {
  const { lots, error } = useLots(deployment);
  if (view === "sell") return <Sell deployment={deployment} blocked={blocked} />;
  if (view === "bid") return <Bid deployment={deployment} address={address} lots={lots} error={error} />;
  if (view === "balances") return <Balances deployment={deployment} />;
  if (view === "lots") return <Lots deployment={deployment} lots={lots} error={error} empty="No lots yet. Sell the first block." />;
  return (
    <Lots
      deployment={deployment}
      lots={lots?.filter(({ seller }) => seller === address)}
      error={error}
      empty="You have not sold anything here yet. Open a lot under Sell."
    />
  );
}

function Workspace({ deployment, address }: Props & { address: Address }) {
  const view = useView();
  const heading = useRef<HTMLHeadingElement>(null);
  const seen = useRef(view);
  const step = useNextStep(deployment, SPENDS[view], useAction());

  useEffect(() => {
    if (seen.current === view) return;
    seen.current = view;
    scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [view]);

  const nav = (
    <nav aria-label="App">
      {VIEWS.map(({ id, label }) => (
        <a key={id} href={`#${id}`} aria-current={id === view ? "page" : undefined}>
          {label}
        </a>
      ))}
    </nav>
  );
  return (
    <AppFrame nav={nav} account={<Account />}>
      <div className="desk-view">
        <h1 ref={heading} tabIndex={-1}>
          {HEADINGS[view].title}
        </h1>
        <p className="lead">{HEADINGS[view].lead}</p>
        {step && (
          <div className="sheet">
            <NextStepBar step={step} />
          </div>
        )}
        <ViewBody key={view} deployment={deployment} address={address} view={view} blocked={step !== undefined} />
      </div>
    </AppFrame>
  );
}

/** Keyed by address: another account starts with an empty screen, and disconnecting leaves only public data. */
function Counter({ deployment }: Props) {
  const { address } = useAccount();
  return address ? <Workspace key={address} deployment={deployment} address={address} /> : <PublicDesk deployment={deployment} />;
}

/** Everything that needs a wallet or encryption. */
export default function Desk({ deployment }: Props) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ZamaProvider config={zamaConfig}>
          <Counter deployment={deployment} />
        </ZamaProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
