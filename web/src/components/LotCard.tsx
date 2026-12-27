import { useState, type FormEvent, type ReactNode } from "react";
import { useAccount, useReadContracts } from "wagmi";
import { motion } from "motion/react";
import type { Hex } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { shortAddress, toUnits } from "../lib/amount";
import { fromUnits } from "../lib/amount";
import { Notice } from "../lib/notice";
import { useAction } from "../lib/useAction";
import { isEmpty, useReveal } from "../lib/useReveal";
import { useFunds } from "../lib/useFunds";
import { useSeal } from "../lib/useSeal";
import { useSend } from "../lib/useSend";
import { useNow } from "../lib/useNow";
import { invitePath } from "../lib/routes";
import { testMakerAddresses } from "../lib/testMakers";
import type { Lot } from "../lib/useLots";
import { Code } from "./Code";
import { CopyButton } from "./CopyButton";
import { SaleResult } from "./SaleResult";
import { Field } from "./Field";
import { Sealed } from "./Sealed";
import { Status } from "./Status";
import { TestMakerDesk } from "./TestMakerDesk";

function Term({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface AmountsProps {
  handles: readonly [size: Hex, floor: Hex, best: Hex, ...rest: Hex[]];
  settled: boolean;
  isSeller: boolean;
  isBuyer: boolean;
  anyBid: boolean;
}

/** 95 seconds reads as 1:35, and a long wait as hours. */
function countdown(seconds: number): string {
  if (seconds >= 3600) return `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`;
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

/** The encrypted amounts: codes to an outsider, a "Read" button to whoever may open them. */
function Amounts({ handles, settled, isSeller, isBuyer, anyBid }: AmountsProps) {
  const [size, floor, best] = handles;
  if (!isSeller && !isBuyer) {
    return (
      <>
        <Term name="Block size">
          <Code handle={size} />
        </Term>
        <Term name="Lowest total">
          <Code handle={floor} />
        </Term>
        {anyBid && (
          <Term name={settled ? "Price, if it sold" : "Best bid"}>
            <Code handle={best} />
          </Term>
        )}
      </>
    );
  }
  return (
    <>
      <Term name="Block size">
        <Sealed handle={size} name="the block size" />
      </Term>
      {isSeller && (
        <Term name="Your minimum">
          <Sealed handle={floor} name="your minimum" />
        </Term>
      )}
    </>
  );
}

export function LotCard({ deployment, lot }: { deployment: Deployment; lot: Lot }) {
  const { id, seller, buyers, deadline, settled } = lot;
  const { address } = useAccount();
  const [total, setTotal] = useState("");
  const action = useAction();
  const { send } = useSend();
  const checkFunds = useFunds(deployment.desk);
  const seal = useSeal(deployment.desk);
  const now = useNow();
  const desk = { address: deployment.desk, abi: blindRFQAbi } as const;
  const viewer = address ?? deployment.desk;
  const reads = useReadContracts({
    contracts: [
      { ...desk, functionName: "getRequestHandles", args: [id] },
      { ...desk, functionName: "quoteOf", args: [id, viewer] },
      { ...desk, functionName: "wonBy", args: [id, viewer] },
      { ...desk, functionName: "balanceOf", args: [viewer, deployment.quote.address] },
    ],
    query: { refetchInterval: ({ state }) => (state.error || state.data?.some(({ error }) => error) ? 5000 : false) },
    // Results appear when the sale settles, also when someone else settles it. Then these are read again.
    scopeKey: settled ? "settled" : "open",
  });
  const sent = useReadContracts({
    contracts: buyers.map((buyer) => ({ ...desk, functionName: "hasQuoted" as const, args: [id, buyer] as const })),
    query: { refetchInterval: 15_000 },
  });
  const handles = reads.data?.[0].result;
  const wallet = reads.data?.[3].result;
  const balance = useReveal(wallet ? [wallet] : []);
  const unread = reads.error ?? reads.data?.find(({ error }) => error)?.error;
  const isSeller = seller === address;
  const isBuyer = address !== undefined && buyers.includes(address);
  // Only the seller who made them plays the test buyers, not another account in the same browser.
  const testMakers = isSeller ? testMakerAddresses(deployment.desk).filter((maker) => buyers.includes(maker)) : [];
  const quoted = address !== undefined && sent.data?.[buyers.indexOf(address)]?.result === true;
  // A failed read is not a missing bid.
  const bids = sent.data?.every(({ status }) => status === "success") ? sent.data.filter(({ result }) => result).length : undefined;
  const open = !settled && now < deadline;
  const phase = settled ? "Settled" : open ? `Closes in ${countdown(deadline - now)}` : "Waiting for its result";

  /** The bid in base units. Knows the limit only once the bidder has opened their balance. */
  function affordable(text: string): bigint {
    const amount = toUnits(text);
    const held = wallet && balance.values?.[wallet];
    if (typeof held === "bigint" && amount > held) {
      throw new Notice(`You have ${fromUnits(held)} ${deployment.quote.symbol}. A higher bid would count as zero`);
    }
    return amount;
  }

  function quote(event: FormEvent) {
    event.preventDefault();
    action.run(async (step) => {
      const amount = affordable(total);
      await checkFunds(deployment.quote, amount, step);
      step("Locking your bid in your browser");
      const { codes, proof } = await seal([amount]);
      const [sealedTotal] = codes;
      if (!sealedTotal) throw new Notice("Zama returned no code. Nothing was sent. Try again");
      await send({ ...desk, functionName: "submitQuote", args: [id, sealedTotal, proof] }, { step, label: `Sending your bid for lot ${id}` });
      return "Your bid is locked in. Come back when bidding closes.";
    });
  }

  function settle() {
    action.run(async (step) => {
      await send({ ...desk, functionName: "settle", args: [id] }, { step, label: `Comparing the locked bids of lot ${id}` });
      return isSeller ? "The sale is closed" : "The sale is closed. The buyers and the seller can read their results.";
    });
  }

  return (
    <motion.li layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="lot">
      <header>
        <h3>Lot {id.toString()}</h3>
        <span className="muted">{phase}</span>
      </header>
      <p className="hint">
        Seller {isSeller ? "you" : shortAddress(seller)}. Invited: {buyers.map((buyer) => (buyer === address ? "you" : shortAddress(buyer))).join(", ")}.
        {!open && ` Bidding closed ${new Date(deadline * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.`}
      </p>
      {isSeller && open && <CopyButton text={location.origin + invitePath(id)} label="Copy invite link for buyers" />}
      <dl>
        <Term name="Bids sent">{bids === undefined ? "not read yet" : `${bids} of ${buyers.length}`}</Term>
        {handles && (
          <Amounts handles={handles} settled={settled} isSeller={isSeller} isBuyer={isBuyer} anyBid={Boolean(bids)} />
        )}
        {quoted && (
          <Term name="Your bid">
            <Sealed handle={reads.data?.[1].result} name="your bid" />
          </Term>
        )}
        {quoted && settled && (
          <Term name="Did you win">
            <Sealed handle={reads.data?.[2].result} name="whether you won" format={(value) => (value ? "You won" : "No, refunded")} wins />
          </Term>
        )}
      </dl>
      {unread && <p className="failed">BSC testnet is not answering, so parts of this lot are missing. This page keeps trying.</p>}
      {!open && !settled && (
        <p className="hint">
          {bids === 0 ? "Nobody sent a bid. Closing the lot returns the block to the seller." : "The bids stay locked in the contract until someone asks it to pick the winner."}{" "}
          {address ? "Anyone can do that" : "Anyone can do that with a connected wallet"}, and the result is the same.
        </p>
      )}
      {isBuyer && wallet && isEmpty(wallet) && open && (
        <p className="hint">
          You have no {deployment.quote.symbol} to bid with yet. <a href="#bid">Get some for free under Bid</a>
        </p>
      )}
      {isBuyer && wallet && !isEmpty(wallet) && bids !== undefined && !quoted && open && (
        <form onSubmit={quote} className="inline">
          <Field label={`Your bid for the whole block (${deployment.quote.symbol}), hidden`} value={total} onChange={setTotal} check={affordable} />
          <button type="submit" className="btn white" disabled={action.busy}>
            Lock in my bid
          </button>
          <p className="hint">
            Your {deployment.quote.symbol} balance: <Sealed handle={wallet} name={`your ${deployment.quote.symbol} balance`} />
          </p>
          <p className="hint">
            A bid above it counts as zero. Once sent, a bid cannot be changed or taken back. If you lose, all of it returns to
            your balance.
          </p>
        </form>
      )}
      {isSeller && settled && handles && (
        <SaleResult
          filled={handles[4]}
          best={handles[2]}
          bestIndex={handles[3]}
          buyers={buyers}
          testMakers={testMakerAddresses(deployment.desk)}
          symbol={deployment.quote.symbol}
        />
      )}
      {isSeller && open && <p className="hint">When the time is up, press "Pick the winner" here. You can close this page until then.</p>}
      {address && !open && !settled && (
        <button type="button" className="btn white" onClick={settle} disabled={action.busy}>
          {bids === 0 ? "Close the lot" : "Pick the winner"}
        </button>
      )}
      {testMakers.length > 0 && (
        <TestMakerDesk deployment={deployment} id={id} makers={testMakers} open={open} settled={settled} />
      )}
      <Status action={action} />
    </motion.li>
  );
}
