import { useState, type FormEvent } from "react";
import { usePublicClient, useReadContracts } from "wagmi";
import type { Address } from "viem";
import { blindRFQAbi } from "../abi/BlindRFQ";
import type { Deployment } from "../lib/deployment";
import { toUnits } from "../lib/amount";
import { Notice, within } from "../lib/notice";
import { testMaker } from "../lib/testMakers";
import { useAction } from "../lib/useAction";
import { Field } from "./Field";
import { Status } from "./Status";

const LATE = "Zama did not answer in 90 seconds. Try again in a moment";
/** Around the example minimum of 298,000, so the second one wins. */
const EXAMPLES = ["299,000", "301,500"];

interface Props {
  deployment: Deployment;
  id: bigint;
  makers: Address[];
  open: boolean;
  settled: boolean;
}

/** Quotes and results of the test makers this browser holds, shown inside the request they were invited to. */
export function TestMakerDesk({ deployment, id, makers, open, settled }: Props) {
  const [totals, setTotals] = useState(() => makers.map((_, index) => EXAMPLES[index] ?? ""));
  const [results, setResults] = useState<string[]>([]);
  const action = useAction();
  const client = usePublicClient();
  const desk = { address: deployment.desk, abi: blindRFQAbi } as const;
  const quotes = useReadContracts({
    contracts: makers.map((maker) => ({ ...desk, functionName: "hasQuoted" as const, args: [id, maker] as const })),
  });
  const waiting = makers.filter((_, index) => quotes.data?.[index]?.result === false);

  function quote(event: FormEvent) {
    event.preventDefault();
    action.run(async (step) => {
      const amounts = waiting.map((maker) => toUnits(totals[makers.indexOf(maker)] ?? ""));
      for (const [index, address] of waiting.entries()) {
        const name = `Test buyer ${makers.indexOf(address) + 1}`;
        const maker = testMaker(deployment.desk, address);
        step(`${name} locks its bid`);
        const sealed = await within(maker.encrypt([amounts[index]!]), LATE);
        step(`${name} sends it`);
        await maker.send(deployment.desk, blindRFQAbi, "submitQuote", [id, sealed.encryptedValues[0], sealed.inputProof]);
      }
      return "";
    });
  }

  function openResults() {
    action.run(async (step) => {
      if (!client) throw new Notice("Connect a wallet first");
      const lines: string[] = [];
      for (const [index, address] of makers.entries()) {
        const name = `Test buyer ${index + 1}`;
        step(`${name} asks to read its own result`);
        const won = await client.readContract({ ...desk, functionName: "wonBy", args: [id, address] });
        const result = await within(testMaker(deployment.desk, address).read(won), LATE);
        lines.push(`${name}: ${result === true ? "won the block" : "did not win, refunded"}`);
      }
      setResults(lines);
      return "";
    });
  }

  if (open && waiting.length > 0) {
    return (
      <form onSubmit={quote} className="inline">
        <p className="hint">You play the test buyers, so type their bids. A real buyer does this on their own screen, and you never see it.</p>
        {waiting.map((maker) => {
          const index = makers.indexOf(maker);
          return (
            <Field
              key={maker}
              label={`Bid of test buyer ${index + 1} (${deployment.quote.symbol}, whole block)`}
              value={totals[index] ?? ""}
              onChange={(value) => setTotals(totals.map((total, i) => (i === index ? value : total)))}
              check={toUnits}
            />
          );
        })}
        <button type="submit" className="btn white" disabled={action.busy}>
          {waiting.length > 1 ? "Lock in their bids" : "Lock in this bid"}
        </button>
        <Status action={action} />
      </form>
    );
  }
  if (!settled || waiting.length === makers.length) return null;
  return (
    <div className="inline">
      {results.length === 0 && (
        <button type="button" className="btn dark" onClick={openResults} disabled={action.busy}>
          Read the test buyers' results
        </button>
      )}
      {results.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <Status action={action} />
    </div>
  );
}
