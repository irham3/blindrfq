import { useState } from "react";
import { usePublicClient, useSendTransaction } from "wagmi";
import { parseEther, type Address } from "viem";
import { bscTestnet } from "viem/chains";
import type { Deployment } from "../lib/deployment";
import { shortAddress } from "../lib/amount";
import { TEST_MAKER_FUNDS, createTestMakers, testMaker, testMakerAddresses } from "../lib/testMakers";
import { useAction } from "../lib/useAction";
import { Status } from "./Status";

const GAS = parseEther("0.001");

/** Lets one person try the whole desk: two makers whose keys live in this browser. */
export function TestMakers({ deployment, onInvite }: { deployment: Deployment; onInvite: (makers: Address[]) => void }) {
  const [makers, setMakers] = useState(() => testMakerAddresses(deployment.desk));
  const [ready, setReady] = useState(false);
  const action = useAction();
  const client = usePublicClient();
  const { mutateAsync: sendTransaction } = useSendTransaction();

  function prepare() {
    action.run(async (step) => {
      if (!client) throw new Error("No RPC client for this chain");
      const addresses = createTestMakers(deployment.desk);
      setMakers(addresses);
      for (const [index, address] of addresses.entries()) {
        const name = `test maker ${index + 1}`;
        if ((await client.getBalance({ address })) < GAS / 2n) {
          step(`Sending 0.001 tBNB for gas to ${name}`);
          const hash = await sendTransaction({ to: address, value: GAS, chainId: bscTestnet.id });
          await client.waitForTransactionReceipt({ hash });
        }
        step(`Depositing test ${deployment.quote.symbol} for ${name}`);
        await testMaker(deployment.desk, address).deposit(deployment.quote.address, TEST_MAKER_FUNDS);
      }
      setReady(true);
      onInvite(addresses);
    });
  }

  return (
    <section aria-labelledby="test-makers-title">
      <h2 id="test-makers-title">No second wallet?</h2>
      <p className="hint">
        Create two test makers in this browser. Your wallet sends each one 0.001 tBNB for gas, and they quote with
        their own throwaway keys and test {deployment.quote.symbol}. Never send them anything of value.
      </p>
      {makers.length > 0 && <p className="hint">Test makers: {makers.map(shortAddress).join(", ")}</p>}
      <div className="inline">
        <button type="button" className="quiet" onClick={prepare} disabled={action.busy}>
          {makers.length > 0 ? "Top up the test makers" : "Create test makers"}
        </button>
        {makers.length > 0 && !action.busy && (
          <button type="button" className="quiet" onClick={() => onInvite(makers)}>
            Invite them below
          </button>
        )}
      </div>
      {ready && <p className="hint">Both are funded and on the invitation list below.</p>}
      <Status action={action} />
    </section>
  );
}
