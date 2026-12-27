import { useState } from "react";
import { useDecryptPublicValues } from "@zama-fhe/react-sdk";
import { useAccount, usePublicClient, useReadContract, useReadContracts } from "wagmi";
import { parseEventLogs, type Address } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { toUnits } from "../lib/amount";
import { Notice, within } from "../lib/notice";
import { useAction, type Step } from "../lib/useAction";
import { useDeposit } from "../lib/useDeposit";
import { useSend } from "../lib/useSend";
import { Sealed } from "./Sealed";
import { Status } from "./Status";

function TokenRow({ desk, token, symbol }: { desk: Address; token: Address; symbol: string }) {
  const { address } = useAccount();
  const [amount, setAmount] = useState("");
  const action = useAction();
  const { send } = useSend();
  const putIn = useDeposit(desk);
  const proveDecryption = useDecryptPublicValues();
  const balance = useReadContract({
    address: desk,
    abi: blindRFQAbi,
    functionName: "balanceOf",
    args: address ? [address, token] : undefined,
    query: { enabled: Boolean(address) },
  });

  function deposit() {
    action.run(async (step) => {
      return putIn(token, toUnits(amount), step);
    });
  }

  const readWithdrawal = useWithdrawalReader(desk);
  const unfinished = useUnfinishedWithdrawals(desk, token);

  async function finalize(id: bigint, step: Step) {
    step("Zama is checking the amount against your balance");
    const [, , , approved] = await readWithdrawal(id);
    const proof = await within(
      proveDecryption.mutateAsync([approved]),
      "Zama did not answer in 90 seconds. Your withdrawal is saved. Press \"Finish it\" in a moment",
    );
    await send(
      {
      address: desk,
      abi: blindRFQAbi,
      functionName: "finalizeWithdrawal",
      args: [id, proof.abiEncodedClearValues, proof.decryptionProof],
      },
      { step, label: "Finishing the withdrawal, 2 of 2" },
    );
    await unfinished.refetch();
    if (proof.clearValues[approved] !== true) throw new Notice("Refused: your balance is lower than the amount. Nothing was taken from it");
    return "Paid out to your wallet";
  }

  function withdraw() {
    action.run(async (step) => {
      const units = toUnits(amount);
      const receipt = await send(
        { address: desk, abi: blindRFQAbi, functionName: "requestWithdrawal", args: [token, units] },
        { step, label: "Requesting the withdrawal, 1 of 2" },
      );
      const [event] = parseEventLogs({ abi: blindRFQAbi, logs: receipt.logs, eventName: "WithdrawalRequested" });
      if (!event) throw new Notice("The withdrawal was requested. Reload the page and press \"Finish it\"");
      return finalize(event.args.withdrawalId, step);
    });
  }

  return (
    <div className="token">
      <span className="symbol">{symbol}</span>
      <Sealed handle={balance.data} name={`your ${symbol} balance`} />
      <label>
        <span className="visually-hidden">{symbol} amount</span>
        <input inputMode="decimal" placeholder="Amount" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <button type="button" className="btn white" onClick={deposit} disabled={action.busy}>
        Deposit
      </button>
      <button type="button" className="btn dark" onClick={withdraw} disabled={action.busy}>
        Withdraw
      </button>
      {unfinished.ids.map((id) => (
        <p key={id.toString()} className="status">
          Withdrawal {id.toString()} was started and not paid out. The amount is set aside for you.{" "}
          <button type="button" className="link" disabled={action.busy} onClick={() => action.run((step) => finalize(id, step))}>
            Finish it
          </button>
        </p>
      ))}
      <Status action={action} />
    </div>
  );
}

/** Step 1 already took the amount from the sealed balance, so a stopped step 2 must stay reachable. */
function useUnfinishedWithdrawals(desk: Address, token: Address) {
  const { address } = useAccount();
  const count = useReadContract({ address: desk, abi: blindRFQAbi, functionName: "withdrawalCount" });
  // Reads every withdrawal: fine for a testnet desk, a mainnet one would index the events.
  const all = useReadContracts({
    contracts: Array.from({ length: Number(count.data ?? 0n) }, (_, index) => ({
      address: desk,
      abi: blindRFQAbi,
      functionName: "getWithdrawal" as const,
      args: [BigInt(index + 1)] as const,
    })),
  });
  const ids = (all.data ?? []).flatMap((entry, index) => {
    if (!entry.result) return [];
    const [account, asset, , , done] = entry.result;
    return account === address && asset === token && !done ? [BigInt(index + 1)] : [];
  });
  const refetch = async () => {
    await count.refetch();
    await all.refetch();
  };
  return { ids, refetch };
}

function useWithdrawalReader(desk: Address) {
  const client = usePublicClient();
  return (id: bigint) => {
    if (!client) throw new Notice("Connect a wallet first");
    return client.readContract({ address: desk, abi: blindRFQAbi, functionName: "getWithdrawal", args: [id] });
  };
}

export function Balances({ deployment }: { deployment: Deployment }) {
  return (
    <div className="sheet balances">
      {[deployment.base, deployment.quote].map((token) => (
        <TokenRow key={token.address} desk={deployment.desk} token={token.address} symbol={token.symbol} />
      ))}
    </div>
  );
}
