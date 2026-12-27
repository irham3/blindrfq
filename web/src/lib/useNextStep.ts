import { useAccount, useBalance, useConnect, useReadContract, useSwitchChain } from "wagmi";
import { parseEther } from "viem";
import { bscTestnet } from "viem/chains";
import { blindRFQAbi } from "../abi/BlindRFQ";
import { toUnits } from "./amount";
import type { Deployment } from "./deployment";
import { explain } from "./explain";
import type { Role } from "./sale";
import type { ActionState } from "./useAction";
import { useDeposit } from "./useDeposit";

/** Setting up, selling one lot and withdrawing used 0.0009 tBNB on 26 December 2026. */
const ENOUGH_GAS = parseEther("0.001");
const NOTHING = `0x${"0".repeat(64)}`;

export interface NextStep {
  /** Why the visitor cannot go on yet. */
  missing: string;
  label: string;
  /** Leaves the page when it is a link, runs in it when it is a function. */
  go: string | (() => void);
  busy?: boolean;
  /** Text the visitor needs on the other side of the link. */
  copy?: string;
  /** Where the other ways are described. */
  more?: { label: string; href: string };
}

/**
 * The one thing between this visitor and a real trade, or nothing when the wallet is ready.
 * Test tokens are only asked for when the visitor has a role that spends them.
 */
export function useNextStep(deployment: Deployment, role: Role | undefined, action: ActionState): NextStep | undefined {
  const { address, chainId, isReconnecting } = useAccount();
  const connect = useConnect();
  const network = useSwitchChain();
  const deposit = useDeposit(deployment.desk);
  const token = role === "buyer" ? { ...deployment.quote, amount: "400000" } : { ...deployment.base, amount: "500" };
  const gas = useBalance({ address, chainId: bscTestnet.id, query: { refetchInterval: 5000 } });
  const held = useReadContract({
    address: deployment.desk,
    abi: blindRFQAbi,
    functionName: "balanceOf",
    args: address ? [address, token.address] : undefined,
    chainId: bscTestnet.id,
    query: { enabled: Boolean(address && role) },
  });

  if (isReconnecting && !address) return { missing: "Looking for the wallet you used last time.", label: "Connect wallet", busy: true, go: () => {} };
  const [connector] = connect.connectors;
  if (!("ethereum" in window) || !connector) {
    return { missing: "This browser has no wallet. MetaMask is free. Install it and reload.", label: "Get MetaMask", go: "https://metamask.io/download/" };
  }
  if (!address) {
    const refused = connect.error ? explain(connect.error) : undefined;
    return { missing: refused ?? "Your wallet signs. Its keys never reach this page.", label: "Connect wallet", busy: connect.isPending, go: () => connect.connect({ connector }) };
  }
  if (chainId !== bscTestnet.id) {
    const refused = network.error ? explain(network.error) : undefined;
    return {
      missing: refused ?? "Your wallet is on another network. This adds BSC testnet to it.",
      label: "Switch to BSC testnet",
      busy: network.isPending,
      go: () => network.switchChain({ chainId: bscTestnet.id }),
    };
  }
  if (gas.data && gas.data.value < ENOUGH_GAS) {
    return {
      missing: "You need about 0.001 tBNB for fees. BNB Chain's Telegram bot costs nothing, and this page sees the tBNB arrive. Web faucets ask for real coins in the wallet first.",
      label: "Open the Telegram bot",
      go: "https://t.me/bnbchain_official_bot",
      more: { label: "Compare all sources", href: "/docs#gas" },
      copy: `I would like to get tBNB to my wallet ${address}`,
    };
  }
  if (role && held.data === NOTHING) {
    const amount = `${Number(token.amount).toLocaleString("en-US")} ${token.symbol}`;
    return {
      missing: action.message || `The desk holds none of your ${token.symbol}. Mint some here, with no real value. Three confirmations.`,
      label: `Mint ${amount}`,
      busy: action.busy,
      go: () => action.run((step) => deposit(token.address, toUnits(token.amount), step)),
    };
  }
  return undefined;
}
