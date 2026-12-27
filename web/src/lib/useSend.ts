import { useAccount, usePublicClient, useSendTransaction, useWriteContract } from "wagmi";
import type { Abi, Address, Hash } from "viem";
import { bscTestnet } from "viem/chains";
import { withMargin } from "./gas";
import { Notice } from "./notice";
import { forget, handOver, remember, saved } from "./sentStore";
import type { Step } from "./useAction";

interface Call {
  address: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
}

interface Told {
  step: Step;
  /** What the transaction does. */
  label: string;
  /** Another step follows this one. */
  more?: boolean;
}

const PATIENCE = 120_000;

/** Send a transaction and wait until it is mined, so the next read sees its effect. The hash is saved at once. */
export function useSend() {
  const { address: account, chainId } = useAccount();
  const client = usePublicClient({ chainId: bscTestnet.id });
  const { mutateAsync: writeContract } = useWriteContract();
  const { mutateAsync: sendTransaction } = useSendTransaction();

  function ready() {
    if (!client || !account) throw new Notice("Connect a wallet first");
    if (chainId !== bscTestnet.id) throw new Notice("Switch your wallet to BSC testnet first");
    if (saved(account).length > 0) {
      throw new Notice("An earlier transaction is still being confirmed. Wait for it, so nothing is sent twice");
    }
    return { client, account };
  }

  async function follow({ step, label, more = false }: Told, ask: () => Promise<Hash>) {
    const { client, account } = ready();
    step(label, "wallet");
    const hash = await ask();
    remember(account, { hash, label, more, at: Date.now() });
    step(label, "chain");
    let replaced = false;
    const receipt = await client
      .waitForTransactionReceipt({
        hash,
        timeout: PATIENCE,
        onReplaced: ({ reason }) => {
          replaced = reason !== "repriced";
        },
      })
      .catch((error: unknown) => {
        handOver(hash);
        throw new Notice("Sent, but BSC testnet has not confirmed it yet. Do not send it again. This page keeps watching it", { cause: error });
      });
    forget(account, hash);
    if (replaced) throw new Notice("It was cancelled or replaced in your wallet, so it did not happen");
    if (receipt.status !== "success") throw new Notice("The contract refused it after it was sent. Only the fee was spent");
    return receipt;
  }

  async function send(call: Call, told: Told) {
    const { client, account } = ready();
    // The estimate is also a dry run, so a refusal is named before the wallet asks for a signature.
    const gas = withMargin(await client.estimateContractGas({ ...call, account }));
    return follow(told, () => writeContract({ ...call, account, chainId: bscTestnet.id, gas }));
  }

  const pay = (to: Address, value: bigint, told: Told) => follow(told, () => sendTransaction({ account, to, value, chainId: bscTestnet.id }));

  return { send, pay };
}
