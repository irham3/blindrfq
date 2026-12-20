import { useState } from "react";
import { useDecryptPublicValues } from "@zama-fhe/react-sdk";
import { useAccount, usePublicClient, useReadContract } from "wagmi";
import { parseEventLogs, type Address } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import { mockTokenAbi } from "../abi/MockToken";
import type { Deployment } from "../lib/deployment";
import { toUnits } from "../lib/amount";
import { useAction } from "../lib/useAction";
import { useSend } from "../lib/useSend";
import { Sealed } from "./Sealed";
import { Status } from "./Status";

function TokenRow({ desk, token, symbol }: { desk: Address; token: Address; symbol: string }) {
  const { address } = useAccount();
  const [amount, setAmount] = useState("1000");
  const action = useAction();
  const send = useSend();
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
      const units = toUnits(amount);
      step("Minting test tokens");
      await send({ address: token, abi: mockTokenAbi, functionName: "faucet", args: [units] });
      step("Approving");
      await send({ address: token, abi: mockTokenAbi, functionName: "approve", args: [desk, units] });
      step("Depositing");
      await send({ address: desk, abi: blindRFQAbi, functionName: "deposit", args: [token, units] });
    });
  }

  function withdraw() {
    action.run(async (step) => {
      const units = toUnits(amount);
      step("Requesting withdrawal");
      const receipt = await send({ address: desk, abi: blindRFQAbi, functionName: "requestWithdrawal", args: [token, units] });
      const [event] = parseEventLogs({ abi: blindRFQAbi, logs: receipt.logs, eventName: "WithdrawalRequested" });
      if (!event) throw new Error("Withdrawal event missing from the receipt");
      const id = event.args.withdrawalId;
      step("Waiting for the key network to prove the check");
      const [, , , approved] = await readWithdrawal(id);
      const proof = await proveDecryption.mutateAsync([approved]);
      step("Paying out");
      await send({
        address: desk,
        abi: blindRFQAbi,
        functionName: "finalizeWithdrawal",
        args: [id, proof.abiEncodedClearValues, proof.decryptionProof],
      });
      if (proof.clearValues[approved] !== true) throw new Error("Refused: your sealed balance is lower than the amount");
    });
  }

  const readWithdrawal = useWithdrawalReader(desk);

  return (
    <div className="row">
      <span className="symbol">{symbol}</span>
      <Sealed handle={balance.data} />
      <label className="amount">
        <span className="visually-hidden">{symbol} amount</span>
        <input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <button type="button" onClick={deposit} disabled={action.busy}>
        Deposit
      </button>
      <button type="button" className="quiet" onClick={withdraw} disabled={action.busy}>
        Withdraw
      </button>
      <Status action={action} />
    </div>
  );
}

function useWithdrawalReader(desk: Address) {
  const client = usePublicClient();
  return (id: bigint) => {
    if (!client) throw new Error("No RPC client for this chain");
    return client.readContract({ address: desk, abi: blindRFQAbi, functionName: "getWithdrawal", args: [id] });
  };
}

export function Balances({ deployment }: { deployment: Deployment }) {
  return (
    <section aria-labelledby="balances-title">
      <h2 id="balances-title">Your sealed balances</h2>
      <p className="hint">Deposits are public. Everything you do with them afterwards is not.</p>
      {[deployment.base, deployment.quote].map((token) => (
        <TokenRow key={token.address} desk={deployment.desk} token={token.address} symbol={token.symbol} />
      ))}
    </section>
  );
}
