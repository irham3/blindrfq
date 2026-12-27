import { useState, type FormEvent, type ReactNode } from "react";
import { useEncrypt } from "@zama-fhe/react-sdk";
import { useAccount, useReadContracts } from "wagmi";
import { motion } from "motion/react";
import type { Address, Hex } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { shortAddress, toUnits } from "../lib/amount";
import { useAction } from "../lib/useAction";
import { useSend } from "../lib/useSend";
import { useNow } from "../lib/useNow";
import { invitePath } from "../lib/routes";
import { testMakerAddresses } from "../lib/testMakers";
import type { Lot } from "../lib/useLots";
import { useSealedFlag } from "../lib/useSealedFlag";
import { Code } from "./Code";
import { CopyButton } from "./CopyButton";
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

/** A lot without a sale has no winner, so the index is read only after "Sold" opens as yes. */
function Winner({ filled, bestIndex, makers }: { filled: Hex; bestIndex: Hex; makers: readonly Address[] }) {
  const sold = useSealedFlag(filled);
  if (sold === false) return <span className="muted">no sale</span>;
  if (sold !== true) return <span className="muted">read Sold first</span>;
  return <Sealed handle={bestIndex} format={(value) => shortAddress(makers[Number(value)] ?? "")} />;
}

interface AmountsProps {
  handles: readonly [size: Hex, floor: Hex, best: Hex, bestIndex: Hex, filled: Hex];
  buyers: readonly Address[];
  settled: boolean;
  isSeller: boolean;
  isBuyer: boolean;
  anyBid: boolean;
}

/** The encrypted amounts: codes to an outsider, a "Read" button to whoever may open them. */
function Amounts({ handles, buyers, settled, isSeller, isBuyer, anyBid }: AmountsProps) {
  const [size, floor, best, bestIndex, filled] = handles;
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
      {isSeller && settled && (
        <>
          <Term name="Sold">
            <Sealed handle={filled} format={(value) => (value ? "Yes" : "No, block returned")} />
          </Term>
          <Term name="Sale price">
            <Sealed handle={best} wins />
          </Term>
          <Term name="Winning buyer">
            <Winner filled={filled} bestIndex={bestIndex} makers={buyers} />
          </Term>
        </>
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
  const phase = settled ? "Settled" : open ? `Closes in ${Math.ceil((deadline - now) / 60)} min` : "Bidding closed";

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
    });
  }

  function settle() {
    action.run(async (step) => {
      step("Comparing the locked bids");
      await send({ ...desk, functionName: "settle", args: [id] });
    });
  }

  return (
    <motion.li layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="lot">
      <header>
        <h3>Lot {id.toString()}</h3>
        <span className="muted">{phase}</span>
      </header>
      <p className="hint">
        Seller {isSeller ? "you" : shortAddress(seller)}. Invited: {buyers.map((buyer) => (buyer === address ? "you" : shortAddress(buyer))).join(", ")}
      </p>
      {isSeller && open && <CopyButton text={location.origin + invitePath(id)} label="Copy invite link for buyers" />}
      <dl>
        <Term name="Bids sent">{bids === undefined ? "" : `${bids} of ${buyers.length}`}</Term>
        {handles && (
          <Amounts handles={handles} buyers={buyers} settled={settled} isSeller={isSeller} isBuyer={isBuyer} anyBid={Boolean(bids)} />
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
            Your total bid ({deployment.quote.symbol}), hidden
            <input required inputMode="decimal" value={total} onChange={(event) => setTotal(event.target.value)} />
          </label>
          <button type="submit" className="btn white" disabled={action.busy}>
            Lock in my bid
          </button>
          <p className="hint">
            A bid above <a href="#balances">your balance in the desk</a> counts as zero.
          </p>
        </form>
      )}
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
