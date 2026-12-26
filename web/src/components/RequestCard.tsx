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
import { inviteLink, invitedLot } from "../lib/invite";
import { testMakerAddresses } from "../lib/testMakers";
import { useSealedFlag } from "../lib/useSealedFlag";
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

/** A request without a sale has no winner, so the index is read only after "Sold" opens as yes. */
function Winner({ filled, bestIndex, makers }: { filled: Hex; bestIndex: Hex; makers: readonly Address[] }) {
  const sold = useSealedFlag(filled);
  if (sold === false) return <span className="muted">no sale</span>;
  if (sold !== true) return <span className="muted">read Sold first</span>;
  return <Sealed handle={bestIndex} format={(value) => shortAddress(makers[Number(value)] ?? "")} />;
}

export function RequestCard({ deployment, id }: { deployment: Deployment; id: bigint }) {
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
      { ...desk, functionName: "getRequest", args: [id] },
      { ...desk, functionName: "getRequestHandles", args: [id] },
      { ...desk, functionName: "hasQuoted", args: [id, viewer] },
      { ...desk, functionName: "quoteOf", args: [id, viewer] },
      { ...desk, functionName: "wonBy", args: [id, viewer] },
    ],
  });
  const request = reads.data?.[0].result;
  const handles = reads.data?.[1].result;
  if (!request || !handles) return null;

  const [taker, baseToken, quoteToken, deadline, settled, makers] = request;
  // Anyone can open a request with any token pair. Showing one with other tokens under our
  // symbols could talk a maker into paying for a worthless block, so only our pair is listed.
  if (baseToken !== deployment.base.address || quoteToken !== deployment.quote.address) return null;
  const [size, floor, best, bestIndex, filled] = handles;
  const isTaker = taker === address;
  const isMaker = address !== undefined && makers.includes(address);
  const testMakers = testMakerAddresses(deployment.desk).filter((maker) => makers.includes(maker));
  const quoted = reads.data?.[2].result === true;
  const open = now < Number(deadline);
  const phase = settled ? "Settled" : open ? `Closes in ${Math.ceil((Number(deadline) - now) / 60)} min` : "Bidding closed";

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
    <motion.li layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="request">
      <header>
        <h3>Lot {id.toString()}</h3>
        <span className="muted">{phase}</span>
      </header>
      <p className="hint">
        Seller {isTaker ? "you" : shortAddress(taker)}. Invited: {makers.map((maker) => (maker === address ? "you" : shortAddress(maker))).join(", ")}
      </p>
      {isTaker && open && <CopyButton text={inviteLink(id)} label="Copy invite link for buyers" />}
      {address !== undefined && !isTaker && !isMaker && id === invitedLot() && (
        <p className="failed">The seller did not invite this wallet. Send them your address and ask for a new lot</p>
      )}
      <dl>
        {(isTaker || isMaker) && (
          <Term name="Block size">
            <Sealed handle={size} />
          </Term>
        )}
        {isTaker && (
          <Term name="Your minimum">
            <Sealed handle={floor} />
          </Term>
        )}
        {isTaker && settled && (
          <>
            <Term name="Sold">
              <Sealed handle={filled} format={(value) => (value ? "Yes" : "No, block returned")} />
            </Term>
            <Term name="Sale price">
              <Sealed handle={best} wins />
            </Term>
            <Term name="Winning buyer">
              <Winner filled={filled} bestIndex={bestIndex} makers={makers} />
            </Term>
          </>
        )}
        {quoted && (
          <Term name="Your bid">
            <Sealed handle={reads.data?.[3].result} />
          </Term>
        )}
        {quoted && settled && (
          <Term name="Did you win">
            <Sealed handle={reads.data?.[4].result} format={(value) => (value ? "You won" : "No, refunded")} wins />
          </Term>
        )}
      </dl>
      {isMaker && !quoted && open && (
        <form onSubmit={quote} className="inline">
          <label>
            Your total bid ({deployment.quote.symbol}), hidden
            <input required inputMode="decimal" value={total} onChange={(event) => setTotal(event.target.value)} />
          </label>
          <button type="submit" className="btn white" disabled={action.busy}>
            Lock in my bid
          </button>
        </form>
      )}
      {!open && !settled && (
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
