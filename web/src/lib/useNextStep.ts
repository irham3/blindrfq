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
import { isEmpty } from "./useReveal";

/** Setting up, selling one lot and withdrawing used 0.0009 tBNB on 26 December 2026. */
export const FULL_SALE_GAS = "0.001";
/** Enough to settle one lot or finish one withdrawal. */
export const ONE_STEP_GAS = "0.0003";
const PHONE = /Android|iPhone|iPad/;

export interface NextStep {
  stage: "wallet" | "gas" | "tokens";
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
  /** What to press after coming back from the link. */
  after?: { label: string; go: () => void };
}

/**
 * The one thing between this visitor and a real trade, or nothing when the wallet is ready.
 * Test tokens are only asked for when the visitor has a role that spends them.
 */
export function useNextStep(deployment: Deployment, role: Role | undefined, action: ActionState, fees: string): NextStep | undefined {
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
    query: { enabled: Boolean(address && role), refetchInterval: ({ state }) => (state.data ? false : 5000) },
  });

  if (isReconnecting && !address) return { stage: "wallet", missing: "Looking for the wallet you used last time.", label: "Connect wallet", busy: true, go: () => {} };
  const [connector] = connect.connectors;
  if (!("ethereum" in window) || !connector) {
    return PHONE.test(navigator.userAgent)
      ? {
          stage: "wallet",
          missing: "On a phone, this page runs inside the MetaMask app. If MetaMask is not installed yet, install it, come back and press this again.",
          label: "Open in MetaMask",
          go: `https://metamask.app.link/dapp/${location.host}${location.pathname}${location.search}${location.hash}`,
        }
      : {
          stage: "wallet",
          missing: "This browser has no wallet yet. MetaMask is a free extension. Install it, then come back here.",
          label: "Get MetaMask",
          go: "https://metamask.io/download/",
          after: { label: "I installed it, reload", go: () => location.reload() },
        };
  }
  if (!address) {
    const refused = connect.error ? explain(connect.error) : undefined;
    return { stage: "wallet", missing: connect.isPending
        ? "Answer in your wallet. If no window opened, click its icon, or reload this page."
        : (refused ?? "Your wallet opens and asks you to allow this page."), label: "Connect wallet", busy: connect.isPending, go: () => connect.connect({ connector }) };
  }
  if (chainId !== bscTestnet.id) {
    const refused = network.error ? explain(network.error) : undefined;
    return {
      stage: "wallet",
      missing: refused ?? "Your wallet is on another network. This adds BSC testnet to it.",
      label: "Switch to BSC testnet",
      busy: network.isPending,
      go: () => network.switchChain({ chainId: bscTestnet.id }),
    };
  }
  const unread = !gas.data ? gas : role && !held.data ? held : undefined;
  if (unread) {
    return {
      stage: gas.data ? "tokens" : "gas",
      missing: unread.errorUpdateCount > 0 || unread.failureReason ? "BSC testnet is not answering. This page keeps trying." : "Reading your balance from BSC testnet.",
      label: "Checking your wallet",
      busy: true,
      go: () => {},
    };
  }
  if (gas.data && gas.data.value < parseEther(fees)) {
    return {
      stage: "gas",
      missing: `You need about ${fees} tBNB for fees. Copy the message, send it to BNB Chain's free Telegram bot, and this page sees the tBNB arrive.`,
      label: "Open the Telegram bot",
      go: "https://t.me/bnbchain_official_bot",
      more: { label: "Compare all sources", href: "/docs#gas" },
      copy: `I would like to get tBNB to my wallet ${address}`,
    };
  }
  if (role && held.data && isEmpty(held.data)) {
    const amount = `${Number(token.amount).toLocaleString("en-US")} ${token.symbol}`;
    return {
      stage: "tokens",
      missing: action.message || `${token.symbol} is the test token you ${role === "seller" ? "sell" : "pay with"}. Minting is free. Your wallet asks up to three times.`,
      label: `Mint ${amount}`,
      busy: action.busy,
      go: () => action.run((step) => deposit(token.address, toUnits(token.amount), step)),
    };
  }
  return undefined;
}
