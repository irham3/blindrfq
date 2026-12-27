import { useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useAccount } from "wagmi";
import { ZamaProvider } from "@zama-fhe/react-sdk";
import type { Address } from "viem";
import { Account } from "./components/Account";
import { AppFrame } from "./components/AppFrame";
import { Balances } from "./components/Balances";
import { CopyButton } from "./components/CopyButton";
import { Guide } from "./components/Guide";
import { Lots } from "./components/Lots";
import { NewRequest } from "./components/NewRequest";
import { NextStepBar } from "./components/NextStepBar";
import { TestMakers } from "./components/TestMakers";
import { Undecided } from "./components/Undecided";
import { wagmiConfig, zamaConfig } from "./config";
import type { Deployment } from "./lib/deployment";
import { VIEWS, lotIn, type View } from "./lib/routes";
import type { Role } from "./lib/sale";
import { testMakerAddresses } from "./lib/testMakers";
import { useAction } from "./lib/useAction";
import { useLots } from "./lib/useLots";
import { FULL_SALE_GAS, ONE_STEP_GAS, useNextStep } from "./lib/useNextStep";
import { useView } from "./lib/useView";

const invited = lotIn(location.search);
/** One retry: viem and the Zama SDK already repeat a failed request themselves. */
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

const START = {
  title: "Sell a block, or bid on one",
  lead: "Invite buyers, collect sealed bids and settle with the best one. Outsiders never see the size, the bids or the price. Everything here is free test money.",
};
const HEADINGS: Record<View, { title: string; lead: string }> = {
  lots: START,
  sell: { title: "Sell a block", lead: "Only you and the buyers you invite can read the size. Only you can read your minimum." },
  bid: { title: "Bid on a block", lead: "Your bid is encrypted before it leaves this browser. Losing bids are refunded." },
  mine: { title: "My lots", lead: "The lots you are selling. When bidding closes, pick the winner and read your price." },
  balances: { title: "Balances", lead: "Deposit and withdrawal amounts are public. Bids and sales in between are not." },
};
const SPENDS: Partial<Record<View, Role>> = { sell: "seller", bid: "buyer" };

interface Props {
  deployment: Deployment;
}

function DeskHeading() {
  return (
    <div className="desk-heading">
      <h2>All lots</h2>
      <p className="hint">Sellers, buyers and closing times are public. Sizes, bids and prices are codes to everyone else.</p>
    </div>
  );
}

/** What a visitor without a wallet gets: the way in, then what anyone can read. An invitation shows only its own lot. */
function PublicDesk({ deployment }: Props) {
  const [onlyInvited, setOnlyInvited] = useState(invited !== undefined);
  const { lots, ...read } = useLots(deployment);
  const step = useNextStep(deployment, undefined, useAction(), FULL_SALE_GAS);
  const shown = onlyInvited ? lots?.filter(({ id }) => id === invited) : lots;
  return (
    <AppFrame>
      <div className="desk-view">
        <h1>{onlyInvited ? `You are invited to lot ${invited}` : START.title}</h1>
        <p className="lead">{onlyInvited ? "Connect the wallet the seller invited, then enter your bid." : START.lead}</p>
        <Guide step={step} />
        {!onlyInvited && <DeskHeading />}
        <Lots
          deployment={deployment}
          lots={shown}
          {...read}
          empty={onlyInvited ? `Lot ${invited} does not exist. Ask the seller for the link again.` : "No lots yet. Connect a wallet and sell the first block."}
        />
        {onlyInvited && (
          <button type="button" className="btn dark" onClick={() => setOnlyInvited(false)}>
            Show every lot
          </button>
        )}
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
      <TestMakers deployment={deployment} invited={makers} onInvite={(buyers) => setMakers((typed) => withBuyers(typed, buyers))} />
    </div>
  );
}

function Bid({ deployment, address, lots, ...read }: Props & ReturnType<typeof useLots> & { address: Address }) {
  const mine = lots?.filter(({ buyers }) => buyers.includes(address));
  const uninvited = lots && invited !== undefined && !mine?.some(({ id }) => id === invited);
  return (
    <>
      {uninvited && (
        <p className="failed">
          {lots.some(({ id }) => id === invited)
            ? `The seller did not invite this wallet to lot ${invited}. Send them your address and ask for a new lot.`
            : `Lot ${invited} does not exist. Ask the seller for the link again.`}
        </p>
      )}
      {!(uninvited && mine?.length === 0) && (
        <Lots
          deployment={deployment}
          lots={mine}
          {...read}
          empty="No seller has invited this wallet yet. Send them your address and they send back a link."
        />
      )}
      <CopyButton text={address} label="Copy my address" />
    </>
  );
}

function ViewBody({ deployment, address, view, blocked }: Props & { address: Address; view: View; blocked: boolean }) {
  const { lots, ...read } = useLots(deployment);
  if (view === "sell") return <Sell deployment={deployment} blocked={blocked} />;
  if (view === "bid") return <Bid deployment={deployment} address={address} lots={lots} {...read} />;
  if (view === "balances") return <Balances deployment={deployment} />;
  if (view === "lots") {
    return (
      <>
        <DeskHeading />
        <Lots deployment={deployment} lots={lots} {...read} empty="No lots yet. Sell the first block." />
      </>
    );
  }
  return (
    <Lots
      deployment={deployment}
      lots={lots?.filter(({ seller }) => seller === address)}
      {...read}
      empty="You have not sold anything here yet. Open a lot under Sell."
    />
  );
}

function Workspace({ deployment, address }: Props & { address: Address }) {
  const view = useView();
  const heading = useRef<HTMLHeadingElement>(null);
  const seen = useRef(view);
  // Test buyers that exist already have their fees, so the seller needs no more than the next step costs.
  const started = view === "mine" || view === "balances" || testMakerAddresses(deployment.desk).length > 0;
  const step = useNextStep(deployment, SPENDS[view], useAction(), started ? ONE_STEP_GAS : FULL_SALE_GAS);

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
        <Undecided account={address} />
        {view === "lots" ? (
          <Guide step={step} />
        ) : (
          step && (
            <div className="sheet">
              <NextStepBar step={step} />
            </div>
          )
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
