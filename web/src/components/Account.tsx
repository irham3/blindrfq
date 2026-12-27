import { useAccount, useBalance, useDisconnect } from "wagmi";
import { formatEther } from "viem";
import { bscTestnet } from "viem/chains";
import { shortAddress } from "../lib/amount";

/** The connected wallet in the header. */
export function Account() {
  const { address, chainId } = useAccount();
  const { mutate: disconnect } = useDisconnect();
  const gas = useBalance({ address, chainId: bscTestnet.id });
  if (!address) return null;
  return (
    <div className="account">
      <p>
        <span>{chainId === bscTestnet.id ? "BSC testnet" : "Wrong network"}</span>
        {gas.data && <span>{Number(formatEther(gas.data.value)).toFixed(4)} tBNB</span>}
        <strong title={address}>{shortAddress(address)}</strong>
      </p>
      <button type="button" className="btn dark" onClick={() => disconnect()}>
        Disconnect
      </button>
    </div>
  );
}
