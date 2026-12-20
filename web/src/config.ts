import { createConfig as createWagmiConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { bscTestnet as bscTestnetViem } from "viem/chains";
import { createConfig as createZamaConfig } from "@zama-fhe/react-sdk/wagmi";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { web } from "@zama-fhe/sdk/web";

export const wagmiConfig = createWagmiConfig({
  chains: [bscTestnetViem],
  connectors: [injected()],
  transports: { [bscTestnetViem.id]: http() },
});

export const zamaConfig = createZamaConfig({
  chains: [bscTestnet],
  wagmiConfig,
  relayers: { [bscTestnet.id]: web() },
});
