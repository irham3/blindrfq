import { MemoryStorage, ZamaSDK, type RelayerConfig } from "@zama-fhe/sdk";
import { bscTestnet as zamaBscTestnet } from "@zama-fhe/sdk/chains";
import { createConfig } from "@zama-fhe/sdk/viem";
import { createPublicClient, createWalletClient, fallback, http, type Abi, type Address, type Hex, type TransactionReceipt } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";
import { blindRFQAbi } from "../abi/BlindRFQ.ts";
import { mockTokenAbi } from "../abi/MockToken.ts";
import { withMargin } from "./gas.ts";

interface Options {
  privateKey: Hex;
  desk: Address;
  rpcUrl: string;
  /** Asked when the first node refuses. */
  backupRpcUrl?: string;
  relayer: RelayerConfig;
  onMined?: (step: string, receipt: TransactionReceipt) => void;
  /** Price per gas for every transaction. The node's suggestion when left out. */
  gasPrice?: bigint;
  /** How long to wait for one RPC answer, in milliseconds. */
  timeout?: number;
}

/** Someone trading with a key held in code: a test maker in the browser, or any party in `scripts/sale.ts`. */
export function createParty({ privateKey, desk, rpcUrl, backupRpcUrl, relayer, onMined, gasPrice, timeout }: Options) {
  const account = privateKeyToAccount(privateKey);
  const node = (url: string) => http(url, { retryCount: 5, timeout });
  const transport = backupRpcUrl ? fallback([node(rpcUrl), node(backupRpcUrl)]) : node(rpcUrl);
  const chain = createPublicClient({ chain: bscTestnet, transport });
  const wallet = createWalletClient({ account, chain: bscTestnet, transport });
  const fees = gasPrice === undefined ? {} : { maxFeePerGas: gasPrice, maxPriorityFeePerGas: gasPrice };
  const zama = { ...zamaBscTestnet, network: rpcUrl };
  const sdk = new ZamaSDK(
    createConfig({
      chains: [zama],
      publicClient: chain,
      walletClient: wallet,
      relayers: { [zama.id]: relayer },
      storage: new MemoryStorage(),
    }),
  );

  async function mined(step: string, hash: Hex): Promise<TransactionReceipt> {
    const receipt = await chain.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error(`${step} reverted: ${hash}`);
    onMined?.(step, receipt);
    return receipt;
  }

  async function send(address: Address, abi: Abi, functionName: string, args: unknown[]) {
    const call = { account, address, abi, functionName, args };
    const gas = withMargin(await chain.estimateContractGas(call));
    return mined(functionName, await wallet.writeContract({ ...call, ...fees, gas }));
  }

  async function pay(to: Address, value: bigint) {
    return mined("fund", await wallet.sendTransaction({ to, value, ...fees }));
  }

  async function encrypt(amounts: bigint[]) {
    return sdk.encrypt({
      values: amounts.map((value) => ({ value, type: "euint64" as const })),
      contractAddress: desk,
      userAddress: account.address,
    });
  }

  async function deposit(token: Address, amount: bigint) {
    await send(token, mockTokenAbi, "faucet", [amount]);
    await send(token, mockTokenAbi, "approve", [desk, amount]);
    await send(desk, blindRFQAbi, "deposit", [token, amount]);
  }

  async function read(handle: Hex) {
    await sdk.permits.grantPermit([desk]);
    const values = await sdk.decryption.decryptValues([{ encryptedValue: handle, contractAddress: desk }]);
    return values[handle];
  }

  return { address: account.address, sdk, send, pay, encrypt, deposit, read };
}

export type Party = ReturnType<typeof createParty>;
