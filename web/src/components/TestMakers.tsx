import { useState } from "react";
import { usePublicClient, useSendTransaction } from "wagmi";
import { parseEther, type Address } from "viem";
import { bscTestnet } from "viem/chains";
import type { Deployment } from "../lib/deployment";
import { shortAddress } from "../lib/amount";
import { TEST_MAKER_FUNDS, createTestMakers, testMaker, testMakerAddresses } from "../lib/testMakers";
import { useAction } from "../lib/useAction";
import { Status } from "./Status";

// One deposit and one bid spend about 0.0001 tBNB.
const GAS = parseEther("0.0003");

/** Lets one person try the whole desk: two buyers whose keys live in this browser. */
export function TestMakers({ deployment, invited, onInvite }: { deployment: Deployment; /** The invitation list as typed. */ invited: string; onInvite: (makers: Address[]) => void }) {
  const [makers, setMakers] = useState(() => testMakerAddresses(deployment.desk));
  const action = useAction();
  const client = usePublicClient();
  const { mutateAsync: sendTransaction } = useSendTransaction();

  function prepare() {
    action.run(async (step) => {
      if (!client) throw new Error("No RPC client for this chain");
      const addresses = createTestMakers(deployment.desk);
      setMakers(addresses);
      for (const [index, address] of addresses.entries()) {
        const name = `test buyer ${index + 1}`;
        if ((await client.getBalance({ address })) < GAS / 2n) {
          step(`Sending 0.0003 tBNB for gas to ${name}`);
          const hash = await sendTransaction({ to: address, value: GAS, chainId: bscTestnet.id });
          await client.waitForTransactionReceipt({ hash });
        }
        step(`Depositing test ${deployment.quote.symbol} for ${name}`);
        await testMaker(deployment.desk, address).deposit(deployment.quote.address, TEST_MAKER_FUNDS);
      }
      onInvite(addresses);
      return "Both have money and are on your invitation list. Now open the lot.";
    });
  }

  return (
    <section className="sheet" aria-labelledby="test-makers-title">
      <h2 id="test-makers-title">{makers.length > 0 ? "Your test buyers" : "No buyers yet?"}</h2>
      <p className="hint">
        Make two test buyers in this browser and play them yourself: once the lot is open, you type their bids too. Your
        wallet sends each one 0.0003 tBNB for fees. Never send them anything of value.
      </p>
      {makers.length > 0 && <p className="hint">Test buyers: {makers.map(shortAddress).join(", ")}</p>}
      <div className="inline">
        <button type="button" className="btn dark" onClick={prepare} disabled={action.busy}>
          {action.busy ? "Preparing the test buyers" : makers.length > 0 ? "Top up the test buyers" : "Create test buyers"}
        </button>
        {makers.length > 0 && !action.busy && !makers.every((maker) => invited.includes(maker)) && (
          <button type="button" className="btn dark" onClick={() => onInvite(makers)}>
            Invite them
          </button>
        )}
      </div>
      <Status action={action} />
    </section>
  );
}
