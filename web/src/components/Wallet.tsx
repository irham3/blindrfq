import { ProviderNotFoundError, useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { bscTestnet } from "viem/chains";
import { shortAddress } from "../lib/amount";

export function Wallet() {
  const { address, chainId } = useAccount();
  const { connect, connectors, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const connector = connectors[0];

  if (!address) {
    return (
      <div>
        <button type="button" className="btn white" disabled={!connector} onClick={() => connector && connect({ connector })}>
          Connect wallet
        </button>
        {error && <p className="failed">{error instanceof ProviderNotFoundError ? "No wallet found in this browser" : error.message.split("\n")[0]}</p>}
      </div>
    );
  }
  return (
    <div className="wallet">
      {chainId !== bscTestnet.id && (
        <button type="button" className="btn white" onClick={() => switchChain({ chainId: bscTestnet.id })}>
          Switch to BSC testnet
        </button>
      )}
      <button type="button" className="btn dark" onClick={() => disconnect()}>
        Disconnect {shortAddress(address)}
      </button>
    </div>
  );
}
