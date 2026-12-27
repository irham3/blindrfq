import { createConfig as createWagmiConfig, createStorage, fallback, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { bscTestnet as bscTestnetViem } from "viem/chains";
import { createConfig as createZamaConfig } from "@zama-fhe/react-sdk/wagmi";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { web } from "@zama-fhe/sdk/web";
import { drop, load, save } from "./lib/storage";

/** The public node the deployment script also uses. */
export const rpcUrl = "https://bsc-testnet.bnbchain.org";

/** Takes over when the first node refuses. viem does not retry every refusal, a 529 for example. */
export const backupRpcUrl = "https://bsc-testnet-rpc.publicnode.com";

export const wagmiConfig = createWagmiConfig({
  chains: [bscTestnetViem],
  connectors: [injected()],
  // Falls back to memory, because some browsers refuse storage and wagmi would stop the page.
  storage: createStorage({ storage: { getItem: load, setItem: save, removeItem: drop } }),
  transports: { [bscTestnetViem.id]: fallback([http(rpcUrl), http(backupRpcUrl)]) },
});

export const zamaConfig = createZamaConfig({
  chains: [{ ...bscTestnet, network: rpcUrl }],
  wagmiConfig,
  relayers: { [bscTestnet.id]: web() },
});
