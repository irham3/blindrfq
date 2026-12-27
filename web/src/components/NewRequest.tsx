import { useState, type FormEvent } from "react";
import { useAccount, usePublicClient, useReadContract } from "wagmi";
import { isAddress, type Address } from "viem";
import { bscTestnet } from "viem/chains";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { toUnits } from "../lib/amount";
import { Notice } from "../lib/notice";
import { useAction } from "../lib/useAction";
import { useFunds } from "../lib/useFunds";
import { useSeal } from "../lib/useSeal";
import { useSend } from "../lib/useSend";
import { Field } from "./Field";
import { Sealed } from "./Sealed";
import { Status } from "./Status";

const MAX_MAKERS = 4;

function parseMakers(text: string): Address[] {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  const makers = parts.filter((part) => isAddress(part));
  if (makers.length !== parts.length) throw new Notice("One of the buyer addresses is not valid");
  if (new Set(makers.map((maker) => maker.toLowerCase())).size !== makers.length) throw new Notice("The same buyer is invited twice");
  if (makers.length === 0 || makers.length > MAX_MAKERS) throw new Notice("Invite one to four buyers");
  return makers;
}

interface Props {
  deployment: Deployment;
  makers: string;
  onMakers: (makers: string) => void;
  /** The wallet still lacks something. The form can be filled in before that is fixed. */
  blocked: boolean;
  onOpened: () => void;
}

export function NewRequest({ deployment, makers, onMakers, blocked, onOpened }: Props) {
  const { address } = useAccount();
  const [size, setSize] = useState("500");
  const [floor, setFloor] = useState("298,000");
  const [minutes, setMinutes] = useState("10");
  const action = useAction();
  const { send } = useSend();
  const checkFunds = useFunds(deployment.desk);
  const seal = useSeal(deployment.desk);
  const client = usePublicClient({ chainId: bscTestnet.id });
  const balance = useReadContract({
    address: deployment.desk,
    abi: blindRFQAbi,
    functionName: "balanceOf",
    args: address ? [address, deployment.base.address] : undefined,
    query: { enabled: Boolean(address) },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    action.run(async (step) => {
      if (!client) throw new Notice("Connect a wallet first");
      const invited = parseMakers(makers);
      const block = toUnits(size);
      const values = [block, toUnits(floor)];
      await checkFunds(deployment.base, block, step);
      step("Locking size and minimum in your browser");
      const { codes, proof } = await seal(values);
      const [sealedSize, sealedFloor] = codes;
      if (!sealedSize || !sealedFloor) throw new Notice("Zama returned no code. Nothing was sent. Try again");
      // The contract goes by the time of the chain, not of this computer.
      const { timestamp } = await client.getBlock();
      const deadline = timestamp + BigInt(minutes) * 60n;
      await send(
        {
          address: deployment.desk,
          abi: blindRFQAbi,
          functionName: "createRequest",
          args: [
            { baseToken: deployment.base.address, quoteToken: deployment.quote.address, deadline, makers: invited },
            sealedSize,
            sealedFloor,
            proof,
          ],
        },
        { step, label: "Opening the lot" },
      );
      onOpened();
      return "The lot is open";
    });
  }

  return (
    <section className="sheet" aria-labelledby="new-title">
      <h2 id="new-title">New lot</h2>
      {!blocked && (
        <p className="hint">
          You sell from the {deployment.base.symbol} you deposited. Balance:{" "}
          <Sealed handle={balance.data} name={`your ${deployment.base.symbol} balance`} />
        </p>
      )}
      <form onSubmit={submit}>
        <Field label={`Block size (${deployment.base.symbol}), hidden`} value={size} onChange={setSize} check={toUnits} />
        <Field label={`Lowest total for the whole block (${deployment.quote.symbol}), hidden`} value={floor} onChange={setFloor} check={toUnits} />
        <Field label="Invited buyers, up to four addresses" value={makers} onChange={onMakers} check={parseMakers} list />
        <label>
          Minutes until bidding closes
          <input required type="number" min="2" max="1440" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </label>
        <button type="submit" className="btn white" disabled={blocked || action.busy || makers.trim() === ""}>
          Encrypt and open the lot
        </button>
        <p className="hint">
          {makers.trim() === "" ? "Add at least one buyer first." : "The lot opens for these buyers only."} Once open, a lot cannot be
          changed or cancelled.
        </p>
        <Status action={action} />
      </form>
    </section>
  );
}
