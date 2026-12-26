import { useState, type FormEvent } from "react";
import { useEncrypt } from "@zama-fhe/react-sdk";
import { useAccount } from "wagmi";
import { isAddress, type Address } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { toUnits } from "../lib/amount";
import { useAction } from "../lib/useAction";
import { useSend } from "../lib/useSend";
import type { NextStep } from "../lib/useNextStep";
import { NextStepBar } from "./NextStepBar";
import { Status } from "./Status";

const MAX_MAKERS = 4;

function parseMakers(text: string): Address[] {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  const makers = parts.filter((part) => isAddress(part));
  if (makers.length !== parts.length) throw new Error("One of the buyer addresses is not valid");
  if (makers.length === 0 || makers.length > MAX_MAKERS) throw new Error("Invite one to four buyers");
  return makers;
}

interface Props {
  deployment: Deployment;
  makers: string;
  onMakers: (makers: string) => void;
  /** What the wallet still lacks. The form can be filled in before that is fixed. */
  next: NextStep | undefined;
}

export function NewRequest({ deployment, makers, onMakers, next }: Props) {
  const { address } = useAccount();
  const [size, setSize] = useState("500");
  const [floor, setFloor] = useState("298,000");
  const [minutes, setMinutes] = useState("10");
  const action = useAction();
  const send = useSend();
  const encrypt = useEncrypt();

  function submit(event: FormEvent) {
    event.preventDefault();
    action.run(async (step) => {
      if (!address) throw new Error("Connect a wallet first");
      const invited = parseMakers(makers);
      const values = [toUnits(size), toUnits(floor)].map((value) => ({ value, type: "euint64" as const }));
      step("Locking size and minimum in your browser");
      const sealed = await encrypt.mutateAsync({ values, contractAddress: deployment.desk, userAddress: address });
      const [sealedSize, sealedFloor] = sealed.encryptedValues;
      if (!sealedSize || !sealedFloor) throw new Error("Encryption returned no values");
      const deadline = BigInt(Math.floor(Date.now() / 1000) + Number(minutes) * 60);
      step("Opening the lot");
      await send({
        address: deployment.desk,
        abi: blindRFQAbi,
        functionName: "createRequest",
        args: [
          { baseToken: deployment.base.address, quoteToken: deployment.quote.address, deadline, makers: invited },
          sealedSize,
          sealedFloor,
          sealed.inputProof,
        ],
      });
    });
  }

  return (
    <section aria-labelledby="new-title">
      <h2 id="new-title">Sell a block</h2>
      <p className="hint">Only you and the buyers you invite can read the size. Only you can read your minimum.</p>
      <form onSubmit={submit}>
        <label>
          Block size ({deployment.base.symbol}), hidden
          <input required inputMode="decimal" value={size} onChange={(event) => setSize(event.target.value)} />
        </label>
        <label>
          Lowest total you accept ({deployment.quote.symbol}), hidden
          <input required inputMode="decimal" value={floor} onChange={(event) => setFloor(event.target.value)} />
        </label>
        <label className="full">
          Invited buyers, up to four addresses
          <textarea required rows={3} placeholder="0x" spellCheck={false} value={makers} onChange={(event) => onMakers(event.target.value)} />
        </label>
        <label>
          Minutes until bidding closes
          <input required type="number" min="2" max="1440" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </label>
        {next ? (
          <NextStepBar step={next} />
        ) : (
          <button type="submit" className="btn white" disabled={action.busy}>
            Encrypt and open the lot
          </button>
        )}
        <Status action={action} />
      </form>
    </section>
  );
}
