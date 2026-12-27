import { useState, type FormEvent, type ReactNode } from "react";
import { useEncrypt } from "@zama-fhe/react-sdk";
import { useAccount, useReadContracts } from "wagmi";
import { motion } from "motion/react";
import type { Hex } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { shortAddress, toUnits } from "../lib/amount";
import { useAction } from "../lib/useAction";
import { useSend } from "../lib/useSend";
import { useNow } from "../lib/useNow";
import { invitePath } from "../lib/routes";
import { testMakerAddresses } from "../lib/testMakers";
import type { Lot } from "../lib/useLots";
import { Code } from "./Code";
import { CopyButton } from "./CopyButton";
import { SaleResult } from "./SaleResult";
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
        <Sealed handle={size} />
      </Term>
      {isSeller && (
        <Term name="Your minimum">
          <Sealed handle={floor} />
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
  const send = useSend();
  const encrypt = useEncrypt();
  const now = useNow();
  const desk = { address: deployment.desk, abi: blindRFQAbi } as const;
  const viewer = address ?? deployment.desk;
  const reads = useReadContracts({
    contracts: [
      { ...desk, functionName: "getRequestHandles", args: [id] },
      { ...desk, functionName: "quoteOf", args: [id, viewer] },
      { ...desk, functionName: "wonBy", args: [id, viewer] },
    ],
    // Results appear when the sale settles, also when someone else settles it. Then these are read again.
    scopeKey: settled ? "settled" : "open",
  });
  const sent = useReadContracts({
    contracts: buyers.map((buyer) => ({ ...desk, functionName: "hasQuoted" as const, args: [id, buyer] as const })),
    query: { refetchInterval: 15_000 },
  });
  const handles = reads.data?.[0].result;
  const isSeller = seller === address;
  const isBuyer = address !== undefined && buyers.includes(address);
  // Only the seller who made them plays the test buyers, not another account in the same browser.
  const testMakers = isSeller ? testMakerAddresses(deployment.desk).filter((maker) => buyers.includes(maker)) : [];
  const quoted = address !== undefined && sent.data?.[buyers.indexOf(address)]?.result === true;
  const bids = sent.data?.filter(({ result }) => result === true).length;
  const open = !settled && now < deadline;
  const phase = settled ? "Settled" : open ? `Closes in ${countdown(deadline - now)}` : "Bidding closed";

  function quote(event: FormEvent) {
    event.preventDefault();
    action.run(async (step) => {
      if (!address) throw new Error("Connect a wallet first");
      step("Locking your bid in your browser");
      const sealed = await encrypt.mutateAsync({
        values: [{ value: toUnits(total), type: "euint64" }],
        contractAddress: deployment.desk,
        userAddress: address,
      });
      const [sealedTotal] = sealed.encryptedValues;
      if (!sealedTotal) throw new Error("Encryption returned no value");
      step("Submitting");
      await send({ ...desk, functionName: "submitQuote", args: [id, sealedTotal, sealed.inputProof] });
      return "Your bid is locked in. Come back when bidding closes.";
    });
  }

  function settle() {
    action.run(async (step) => {
      step("Comparing the locked bids");
      await send({ ...desk, functionName: "settle", args: [id] });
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
        <Term name="Bids sent">{bids === undefined ? "" : `${bids} of ${buyers.length}`}</Term>
        {handles && (
          <Amounts handles={handles} settled={settled} isSeller={isSeller} isBuyer={isBuyer} anyBid={Boolean(bids)} />
        )}
        {quoted && (
          <Term name="Your bid">
            <Sealed handle={reads.data?.[1].result} />
          </Term>
        )}
        {quoted && settled && (
          <Term name="Did you win">
            <Sealed handle={reads.data?.[2].result} format={(value) => (value ? "You won" : "No, refunded")} wins />
          </Term>
        )}
      </dl>
      {isBuyer && sent.data && !quoted && open && (
        <form onSubmit={quote} className="inline">
          <label>
            Your bid for the whole block ({deployment.quote.symbol}), hidden
            <input required inputMode="decimal" value={total} onChange={(event) => setTotal(event.target.value)} />
          </label>
          <button type="submit" className="btn white" disabled={action.busy}>
            Lock in my bid
          </button>
          <p className="hint">
            A bid above <a href="#balances">your balance</a> counts as zero.
          </p>
        </form>
      )}
      {isSeller && settled && handles && (
        <SaleResult
          desk={deployment.desk}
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
          Pick the winner
        </button>
      )}
      {testMakers.length > 0 && (
        <TestMakerDesk deployment={deployment} id={id} makers={testMakers} open={open} settled={settled} />
      )}
      <Status action={action} />
    </motion.li>
  );
}
