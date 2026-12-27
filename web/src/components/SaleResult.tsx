import type { Address, Hex } from "viem";
import { fromUnits, shortAddress } from "../lib/amount";
import { useReveal } from "../lib/useReveal";
import { Slow } from "./Slow";

interface Props {
  filled: Hex;
  best: Hex;
  bestIndex: Hex;
  buyers: readonly Address[];
  testMakers: readonly Address[];
  symbol: string;
}

/** What only the seller may read once a sale has closed: whether it sold, for how much and to whom. */
export function SaleResult({ filled, best, bestIndex, buyers, testMakers, symbol }: Props) {
  const { values, pending, problem, show } = useReveal([filled, best, bestIndex]);

  if (!values) {
    return (
      <div className="inline">
        <button type="button" className="btn white" onClick={show} disabled={pending}>
          {pending ? "Opening your result" : problem ? "Try again" : "Show price and winner"}
        </button>
        {pending && <Slow />}
        {problem && !pending && (
          <p className="failed" role="alert">
            {problem}
          </p>
        )}
      </div>
    );
  }
  // Without a sale the winner's index is 0, which would point at the first buyer.
  if (values[filled] !== true) return <p className="outcome">No sale. Your block is back in your balance.</p>;
  const winner = buyers[Number(values[bestIndex])];
  const test = winner ? testMakers.indexOf(winner) + 1 : 0;
  return (
    <p className="outcome" role="status">
      Sold for{" "}
      <span className="clear hit">
        {fromUnits(BigInt(values[best] ?? 0))} {symbol}
      </span>{" "}
      to {test > 0 && `test buyer ${test}, `}
      {winner && shortAddress(winner)}
    </p>
  );
}
