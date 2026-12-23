import { createConfig as createWagmiConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { bscTestnet as bscTestnetViem } from "viem/chains";
import { createConfig as createZamaConfig } from "@zama-fhe/react-sdk/wagmi";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { web } from "@zama-fhe/sdk/web";

/** The public node the deployment script also uses. */
export const rpcUrl = "https://bsc-testnet-rpc.publicnode.com";

export const wagmiConfig = createWagmiConfig({
  chains: [bscTestnetViem],
  connectors: [injected()],
  transports: { [bscTestnetViem.id]: http(rpcUrl) },
});

export const zamaConfig = createZamaConfig({
  chains: [{ ...bscTestnet, network: rpcUrl }],
  wagmiConfig,
  relayers: { [bscTestnet.id]: web() },
});
