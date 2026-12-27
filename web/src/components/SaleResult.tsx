import { useState } from "react";
import { useDecryptValues, useGrantPermit, useHasPermit } from "@zama-fhe/react-sdk";
import type { Address, Hex } from "viem";
import { fromUnits, shortAddress } from "../lib/amount";
import { explain } from "../lib/explain";
import { Slow } from "./Slow";

interface Props {
  desk: Address;
  filled: Hex;
  best: Hex;
  bestIndex: Hex;
  buyers: readonly Address[];
  testMakers: readonly Address[];
  symbol: string;
}

/** What only the seller may read once a sale has closed: whether it sold, for how much and to whom. */
export function SaleResult({ desk, filled, best, bestIndex, buyers, testMakers, symbol }: Props) {
  const [asked, setAsked] = useState(false);
  const permit = useHasPermit({ contractAddresses: [desk] });
  const grant = useGrantPermit();
  const values = useDecryptValues(
    [filled, best, bestIndex].map((encryptedValue) => ({ encryptedValue, contractAddress: desk })),
    { enabled: asked && permit.data === true },
  );
  const error = grant.error ?? values.error;
  const pending = asked && !error;

  function show() {
    setAsked(true);
    if (permit.data === false) grant.mutate([desk]);
  }

  if (!values.data) {
    return (
      <div className="inline">
        <button type="button" className="btn white" onClick={show} disabled={pending}>
          {pending ? "Decrypting your result" : "Show price and winner"}
        </button>
        {pending && <Slow />}
        {error && <p className="failed">{explain(error)}</p>}
      </div>
    );
  }
  // Without a sale the winner's index is 0, which would point at the first buyer.
  if (values.data[filled] !== true) return <p className="outcome">No sale. Your block is back in your balance.</p>;
  const winner = buyers[Number(values.data[bestIndex])];
  const test = winner ? testMakers.indexOf(winner) + 1 : 0;
  return (
    <p className="outcome" role="status">
      Sold for{" "}
      <span className="clear hit">
        {fromUnits(BigInt(values.data[best] ?? 0))} {symbol}
      </span>{" "}
      to {test > 0 && `test buyer ${test}, `}
      {winner && shortAddress(winner)}
    </p>
  );
}
